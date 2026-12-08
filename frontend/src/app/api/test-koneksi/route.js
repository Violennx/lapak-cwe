import { NextResponse } from 'next/server';
import pool from '@/utils/db';



export async function GET() {
  try {
    const [tables] = await pool.query('SHOW TABLES');
    return NextResponse.json({
      status: 'TERHUBUNG KE TIDB CLOUD DI VERCEL!',
      jumlah_tabel: tables.length,
    });
  } catch (error) {
    return NextResponse.json(
      { status: 'GAGAL KONEK TIDB', error: error.message },
      { status: 500 }
    );
  }
}


export async function POST(request) {
  try {
    const { nama, email, foto_profil } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email tidak ditemukan' }, { status: 400 });
    }

    // 1. Cek apakah email sudah terdaftar di tabel users TiDB Cloud
    const [existingUsers] = await pool.query(
      'SELECT id_user, nama, email, no_hp, foto_profil, foto_qris, alamat, status_akun FROM users WHERE email = ?',
      [email]
    );

    let userData;

    if (existingUsers.length > 0) {
      userData = existingUsers[0];
    } else {
      // 2. Jika belum ada, otomatis buatkan akun baru di tabel users TiDB
      const [insertResult] = await pool.query(
        'INSERT INTO users (nama, email, password, foto_profil, status_akun) VALUES (?, ?, ?, ?, ?)',
        [nama || email.split('@')[0], email, 'GOOGLE_OAUTH', foto_profil || null, 'aktif']
      );

      userData = {
        id_user: insertResult.insertId,
        nama: nama || email.split('@')[0],
        email,
        no_hp: null,
        foto_profil: foto_profil || null,
        foto_qris: null,
        alamat: null,
        status_akun: 'aktif',
      };
    }

    // 3. Catat aktivitas login ke tabel logins
    await pool.query(
      'INSERT INTO logins (id_user, status_login) VALUES (?, ?)',
      [userData.id_user, 'berhasil_google']
    );

    return NextResponse.json({
      message: 'Login Google berhasil',
      user: userData,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal sinkronisasi ke database: ' + error.message },
      { status: 500 }
    );
  }
}