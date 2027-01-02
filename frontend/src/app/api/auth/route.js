import crypto from 'crypto';
import { NextResponse } from 'next/server';
import pool from '@/utils/db';
import { sendOtpEmail } from '@/utils/mailer';

const OTP_COOLDOWN_SECONDS = 60;

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function generateOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

function isGmailAddress(email) {
  return /^[^\s@]+@gmail\.com$/i.test(email);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action } = body;

    // ==================== 1. LOGIN GOOGLE (SUPABASE -> TIDB) ====================
    if (action === 'google') {
      const { name, avatar } = body;
      const email = normalizeEmail(body.email);

      if (!email) {
        return NextResponse.json({ error: 'Email Google tidak ditemukan.' }, { status: 400 });
      }

      const [existing] = await pool.query(
        'SELECT id_user, nama, email, no_hp, foto_profil, foto_qris, alamat, bio, status_akun, role FROM users WHERE LOWER(email) = ?',
        [email]
      );

      let userRow;

      if (existing.length > 0) {
        userRow = existing[0];

        // Jika sebelumnya daftar manual tapi belum verifikasi OTP, Google sudah membuktikan kepemilikan email
        if (userRow.status_akun === 'menunggu_verifikasi') {
          await pool.query(
            "UPDATE users SET status_akun = 'aktif' WHERE id_user = ?",
            [userRow.id_user]
          );
          await pool.query(
            "UPDATE registrations SET status_pendaftaran = 'terverifikasi' WHERE id_user = ?",
            [userRow.id_user]
          );
          await pool.query(
            "UPDATE verifications SET status_verifikasi = 'terverifikasi' WHERE id_user = ? AND status_verifikasi = 'pending'",
            [userRow.id_user]
          );
          userRow.status_akun = 'aktif';
        }
      } else {
        const displayName = (name || '').trim() || email.split('@')[0];
        const [insertRes] = await pool.query(
          'INSERT INTO users (nama, email, password, foto_profil, alamat, status_akun) VALUES (?, ?, ?, ?, ?, ?)',
          [displayName, email, 'GOOGLE_OAUTH', avatar || null, 'Kampus CWE', 'aktif']
        );

        userRow = {
          id_user: insertRes.insertId,
          role: 'user',
          nama: displayName,
          email,
          no_hp: '',
          foto_profil: avatar || '',
          foto_qris: null,
          alamat: 'Kampus CWE',
          bio: '',
          status_akun: 'aktif',
        };
      }

      await pool.query(
        'INSERT INTO logins (id_user, status_login) VALUES (?, ?)',
        [userRow.id_user, 'berhasil_google']
      );

      return NextResponse.json({
        user: {
          id_user: userRow.id_user,
          role: userRow.role || 'user',
          name: userRow.nama,
          email: userRow.email,
          phone: userRow.no_hp || '',
          city: userRow.alamat || 'Kampus CWE',
          bio: userRow.bio || '',
          avatar: userRow.foto_profil || avatar || '',
          foto_qris: userRow.foto_qris || '',
          loginMethod: 'Google',
        },
      });
    }

    // ==================== 2. DAFTAR AKUN BARU (WAJIB @gmail.com + OTP EMAIL) ====================
    if (action === 'register') {
      const name = String(body.name || '').trim();
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');
      const phone = String(body.phone || '').trim();
      const city = String(body.city || '').trim();
      const gender = body.gender || null;
      const birthDate = body.birthDate || null;

      if (!name || !email || !password) {
        return NextResponse.json(
          { error: 'Nama lengkap, email, dan password wajib diisi.' },
          { status: 400 }
        );
      }

      if (password.length < 6) {
        return NextResponse.json(
          { error: 'Password minimal 6 karakter.' },
          { status: 400 }
        );
      }

      if (!isGmailAddress(email)) {
        return NextResponse.json(
          { error: 'Pendaftaran akun baru wajib menggunakan email Google (@gmail.com).' },
          { status: 400 }
        );
      }

      const [cekEmail] = await pool.query(
        'SELECT id_user, role, password, status_akun FROM users WHERE LOWER(email) = ?',
        [email]
      );

      if (cekEmail.length > 0) {
        const existingUser = cekEmail[0];

        if (existingUser.role === 'admin') {
          return NextResponse.json(
            { error: 'Email ini sudah digunakan oleh akun admin. Silakan langsung login.' },
            { status: 400 }
          );
        }

        if (existingUser.password === 'GOOGLE_OAUTH') {
          return NextResponse.json(
            {
              error: 'Email ini sudah pernah terdaftar dan login menggunakan Sign in with Google. Silakan kembali ke Login dan masuk lewat tombol "Sign in with Google".',
              code: 'GOOGLE_ACCOUNT_EXISTS',
            },
            { status: 409 }
          );
        }

        if (existingUser.status_akun === 'menunggu_verifikasi') {
          return NextResponse.json(
            {
              error: 'Email ini sudah terdaftar tetapi belum diverifikasi. Silakan masukkan kode OTP dari email kamu atau klik Kirim ulang kode OTP.',
              code: 'NEED_VERIFICATION',
              email,
            },
            { status: 409 }
          );
        }

        return NextResponse.json(
          { error: 'Email sudah terdaftar. Silakan langsung login.' },
          { status: 400 }
        );
      }

      const [userInsert] = await pool.query(
        'INSERT INTO users (nama, email, password, no_hp, alamat, status_akun, role) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [name, email, password, phone || null, city || null, 'menunggu_verifikasi', 'user']
      );

      const newUserId = userInsert.insertId;

      try {
        await pool.query(
          'INSERT INTO registrations (id_user, nama_lengkap, email, password, no_hp, jenis_kelamin, tanggal_lahir, status_pendaftaran) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [newUserId, name, email, password, phone || null, gender, birthDate, 'menunggu_otp']
        );

        const otp = generateOtp();
        await pool.query(
          `INSERT INTO verifications (id_user, kode_otp, waktu_kirim, waktu_kedaluwarsa, status_verifikasi)
           VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 10 MINUTE), 'pending')`,
          [newUserId, otp]
        );

        await sendOtpEmail({ to: email, name, otp });
      } catch (err) {
        // Rollback supaya user bisa mendaftar ulang dengan bersih jika pengiriman email gagal
        try {
          await pool.query('DELETE FROM verifications WHERE id_user = ?', [newUserId]);
          await pool.query('DELETE FROM registrations WHERE id_user = ?', [newUserId]);
          await pool.query('DELETE FROM users WHERE id_user = ?', [newUserId]);
        } catch (rollbackErr) {
          console.error('Rollback gagal:', rollbackErr);
        }

        return NextResponse.json(
          { error: 'Gagal mengirim kode OTP ke email: ' + err.message },
          { status: 500 }
        );
      }

      return NextResponse.json({
        message: `Kode OTP telah dikirim ke ${email}. Silakan periksa Kotak Masuk atau folder Spam (berlaku 10 menit).`,
        id_user: newUserId,
        email,
        role: 'user',
        needVerification: true,
      });
    }

    // ==================== 3. KIRIM ULANG KODE OTP ====================
    if (action === 'resend_otp') {
      const email = normalizeEmail(body.email);

      if (!email) {
        return NextResponse.json({ error: 'Email wajib diisi.' }, { status: 400 });
      }

      const [rows] = await pool.query(
        'SELECT id_user, nama, email, password, status_akun, role FROM users WHERE LOWER(email) = ?',
        [email]
      );

      if (rows.length === 0) {
        return NextResponse.json({ error: 'Email belum terdaftar.' }, { status: 404 });
      }

      const dbUser = rows[0];

      if (dbUser.role === 'admin') {
        return NextResponse.json(
          { error: 'Akun admin tidak memerlukan verifikasi OTP.' },
          { status: 400 }
        );
      }

      if (dbUser.password === 'GOOGLE_OAUTH') {
        return NextResponse.json(
          {
            error: 'Email ini terdaftar lewat Sign in with Google dan tidak memerlukan kode OTP.',
            code: 'USE_GOOGLE_LOGIN',
          },
          { status: 400 }
        );
      }

      if (dbUser.status_akun === 'aktif') {
        return NextResponse.json(
          { error: 'Akun ini sudah terverifikasi. Silakan langsung login.' },
          { status: 400 }
        );
      }

      const [latestOtp] = await pool.query(
        `SELECT id_verifikasi, TIMESTAMPDIFF(SECOND, waktu_kirim, NOW()) AS elapsed_sec
         FROM verifications
         WHERE id_user = ?
         ORDER BY id_verifikasi DESC
         LIMIT 1`,
        [dbUser.id_user]
      );

      if (latestOtp.length > 0 && latestOtp[0].elapsed_sec !== null && Number(latestOtp[0].elapsed_sec) < OTP_COOLDOWN_SECONDS) {
        const retryAfter = OTP_COOLDOWN_SECONDS - Number(latestOtp[0].elapsed_sec);
        return NextResponse.json(
          {
            error: `Tunggu ${retryAfter} detik sebelum meminta kode OTP baru.`,
            retryAfter,
          },
          { status: 429 }
        );
      }

      await pool.query(
        "UPDATE verifications SET status_verifikasi = 'diganti' WHERE id_user = ? AND status_verifikasi = 'pending'",
        [dbUser.id_user]
      );

      const newOtp = generateOtp();
      const [insertOtp] = await pool.query(
        `INSERT INTO verifications (id_user, kode_otp, waktu_kirim, waktu_kedaluwarsa, status_verifikasi)
         VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 10 MINUTE), 'pending')`,
        [dbUser.id_user, newOtp]
      );

      try {
        await sendOtpEmail({ to: dbUser.email, name: dbUser.nama, otp: newOtp });
      } catch (mailErr) {
        await pool.query(
          "UPDATE verifications SET status_verifikasi = 'gagal_kirim' WHERE id_verifikasi = ?",
          [insertOtp.insertId]
        );
        return NextResponse.json(
          { error: 'Gagal mengirim ulang kode OTP: ' + mailErr.message },
          { status: 500 }
        );
      }

      return NextResponse.json({
        message: `Kode OTP baru telah dikirim ke ${dbUser.email}. Silakan periksa Kotak Masuk atau folder Spam.`,
        retryAfter: OTP_COOLDOWN_SECONDS,
      });
    }

    // ==================== 4. VERIFIKASI KODE OTP ====================
    if (action === 'verify_otp') {
      const email = normalizeEmail(body.email);
      const otp = String(body.otp || '').trim();

      if (!email || !/^\d{6}$/.test(otp)) {
        return NextResponse.json(
          { error: 'Masukkan 6 digit angka kode OTP yang valid.' },
          { status: 400 }
        );
      }

      const [rows] = await pool.query(
        'SELECT id_user, email, status_akun, role FROM users WHERE LOWER(email) = ?',
        [email]
      );

      if (rows.length === 0) {
        return NextResponse.json({ error: 'Akun tidak ditemukan.' }, { status: 404 });
      }

      const dbUser = rows[0];

      if (dbUser.role === 'admin' || dbUser.status_akun === 'aktif') {
        return NextResponse.json({
          message: 'Akun sudah aktif. Silakan login.',
          alreadyVerified: true,
        });
      }

      const [verRows] = await pool.query(
        `SELECT id_verifikasi, kode_otp, (waktu_kedaluwarsa < NOW()) AS is_expired
         FROM verifications
         WHERE id_user = ? AND status_verifikasi = 'pending'
         ORDER BY id_verifikasi DESC
         LIMIT 1`,
        [dbUser.id_user]
      );

      if (verRows.length === 0) {
        return NextResponse.json(
          { error: 'Tidak ada kode OTP aktif. Silakan klik Kirim ulang kode OTP.' },
          { status: 400 }
        );
      }

      const latest = verRows[0];

      if (Number(latest.is_expired) === 1) {
        await pool.query(
          "UPDATE verifications SET status_verifikasi = 'kedaluwarsa' WHERE id_verifikasi = ?",
          [latest.id_verifikasi]
        );
        return NextResponse.json(
          { error: 'Kode OTP sudah kedaluwarsa. Silakan klik Kirim ulang kode OTP.' },
          { status: 400 }
        );
      }

      if (String(latest.kode_otp) !== otp) {
        return NextResponse.json(
          { error: 'Kode OTP tidak sesuai. Periksa kembali kode terbaru di email kamu.' },
          { status: 400 }
        );
      }

      await pool.query(
        "UPDATE verifications SET status_verifikasi = 'terverifikasi' WHERE id_verifikasi = ?",
        [latest.id_verifikasi]
      );
      await pool.query(
        "UPDATE users SET status_akun = 'aktif' WHERE id_user = ?",
        [dbUser.id_user]
      );
      await pool.query(
        "UPDATE registrations SET status_pendaftaran = 'terverifikasi' WHERE id_user = ?",
        [dbUser.id_user]
      );

      return NextResponse.json({
        message: 'Email berhasil diverifikasi! Silakan login ulang menggunakan akun kamu.',
        verified: true,
      });
    }

    // ==================== 5. LOGIN EMAIL & PASSWORD (ADMIN DIKECUALIKAN DARI OTP) ====================
    if (action === 'login') {
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');

      if (!email || !password) {
        return NextResponse.json(
          { error: 'Email dan password wajib diisi.' },
          { status: 400 }
        );
      }

      const [rows] = await pool.query(
        'SELECT id_user, nama, email, password, no_hp, foto_profil, foto_qris, alamat, bio, status_akun, role FROM users WHERE LOWER(email) = ?',
        [email]
      );

      if (rows.length === 0) {
        return NextResponse.json(
          { error: 'Email belum terdaftar. Silakan daftar akun terlebih dahulu.' },
          { status: 401 }
        );
      }

      const dbUser = rows[0];
      const isAdmin = dbUser.role === 'admin';

      // Cek apakah email sebelumnya pernah daftar/login via Google (dikecualikan untuk admin)
      if (!isAdmin && dbUser.password === 'GOOGLE_OAUTH') {
        return NextResponse.json(
          {
            error: 'Email ini sudah pernah terdaftar dan login sebelumnya menggunakan Sign in with Google. Silakan masuk melalui tombol "Sign in with Google" di bawah.',
            code: 'USE_GOOGLE_LOGIN',
          },
          { status: 403 }
        );
      }

      if (dbUser.password !== password) {
        return NextResponse.json({ error: 'Password salah.' }, { status: 401 });
      }

      // Wajib sudah verifikasi OTP untuk user non-admin
      if (!isAdmin && dbUser.status_akun === 'menunggu_verifikasi') {
        return NextResponse.json(
          {
            error: 'Akun kamu belum diverifikasi. Masukkan kode OTP yang dikirim ke email kamu (atau klik Kirim ulang kode OTP).',
            code: 'NEED_VERIFICATION',
            email: dbUser.email,
          },
          { status: 403 }
        );
      }

      if (!isAdmin && dbUser.status_akun !== 'aktif') {
        return NextResponse.json(
          { error: 'Akun kamu sedang tidak aktif. Silakan hubungi Admin CS.' },
          { status: 403 }
        );
      }

      await pool.query(
        'INSERT INTO logins (id_user, status_login) VALUES (?, ?)',
        [dbUser.id_user, 'berhasil']
      );

      return NextResponse.json({
        user: {
          id_user: dbUser.id_user,
          role: dbUser.role || 'user',
          name: dbUser.nama,
          email: dbUser.email,
          phone: dbUser.no_hp || '',
          city: dbUser.alamat || 'Bekasi',
          bio: dbUser.bio || '',
          avatar: dbUser.foto_profil || '',
          foto_qris: dbUser.foto_qris || '',
          loginMethod: 'Email',
        },
      });
    }

    return NextResponse.json({ error: 'Action tidak valid.' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Database error: ' + error.message },
      { status: 500 }
    );
  }
}