import { NextResponse } from 'next/server';
import pool from '@/utils/db';

export async function POST(request) {
  try {
    const body = await request.json();
    const { action } = body;

    // ==================== 1. LOGIN GOOGLE (SUPABASE -> TIDB) ====================
    if (action === 'google') {
      const { name, email, avatar } = body;
      if (!email) {
        return NextResponse.json({ error: 'Email Google tidak ditemukan' }, { status: 400 });
      }

      const [existing] = await pool.query(
        'SELECT id_user, nama, email, no_hp, foto_profil, foto_qris, alamat, status_akun, role FROM users WHERE email = ?',
        [email]
      );

      let userRow;

      if (existing.length > 0) {
        userRow = existing[0];
      } else {
        const displayName = name || email.split('@')[0];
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
          avatar: userRow.foto_profil || avatar || '',
          foto_qris: userRow.foto_qris || '',
          loginMethod: 'Google',
        },
      });
    }

    // ==================== 2. DAFTAR AKUN BARU ====================
    if (action === 'register') {
      const { name, email, password, phone, city, gender, birthDate } = body;

      const [cekEmail] = await pool.query('SELECT id_user FROM users WHERE email = ?', [email]);
      if (cekEmail.length > 0) {
        return NextResponse.json(
          { error: 'Email sudah terdaftar. Silakan langsung login.' },
          { status: 400 }
        );
      }

      const [userInsert] = await pool.query(
        'INSERT INTO users (nama, email, password, no_hp, alamat, status_akun) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, password, phone || null, city || null, 'aktif']
      );

      const newUserId = userInsert.insertId;

      await pool.query(
        'INSERT INTO registrations (id_user, nama_lengkap, email, password, no_hp, jenis_kelamin, tanggal_lahir, status_pendaftaran) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [newUserId, name, email, password, phone || null, gender || null, birthDate || null, 'terverifikasi']
      );

      return NextResponse.json({
        message: 'Registrasi berhasil',
        id_user: newUserId,
        role: 'user',
      });
    }

    // ==================== 3. LOGIN EMAIL & PASSWORD ====================
    if (action === 'login') {
      const { email, password } = body;

      const [rows] = await pool.query(
        'SELECT id_user, nama, email, password, no_hp, foto_profil, foto_qris, alamat, status_akun, role FROM users WHERE email = ?',
        [email]
      );

      if (rows.length === 0) {
        return NextResponse.json(
          { error: 'Email belum terdaftar. Silakan daftar akun terlebih dahulu.' },
          { status: 401 }
        );
      }

      const dbUser = rows[0];
      if (dbUser.password !== 'GOOGLE_OAUTH' && dbUser.password !== password) {
        return NextResponse.json({ error: 'Password salah.' }, { status: 401 });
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
          avatar: dbUser.foto_profil || '',
          foto_qris: dbUser.foto_qris || '',
          loginMethod: 'Email',
        },
      });
    }

    return NextResponse.json({ error: 'Action tidak valid' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Database error: ' + error.message },
      { status: 500 }
    );
  }
}