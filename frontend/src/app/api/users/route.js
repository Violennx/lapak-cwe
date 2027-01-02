import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: AMBIL PROFIL USER ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_user = searchParams.get('id_user');

    if (!id_user) {
      return NextResponse.json({ error: 'id_user wajib diisi' }, { status: 400 });
    }

    const [rows] = await pool.query(
      `SELECT 
        id_user, nama, email, no_hp, foto_profil, foto_qris, alamat, bio,
        status_akun, role, jumlah_pengikut, status_keaktifan, kecepatan_balasan, tanggal_daftar
      FROM users 
      WHERE id_user = ? LIMIT 1`,
      [id_user]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: 'User tidak ditemukan' }, { status: 404 });
    }

    return NextResponse.json({ user: rows[0] });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat profil user: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== PUT: UPDATE / EDIT PROFIL USER ====================
export async function PUT(request) {
  try {
    const body = await request.json();
    const { id_user, nama, no_hp, alamat, bio, foto_profil, foto_qris } = body;
    const hasBio = Object.prototype.hasOwnProperty.call(body, 'bio');
    const sanitizedBio = hasBio ? String(bio ?? '').trim() : '';

    if (hasBio && sanitizedBio.length > 200) {
      return NextResponse.json(
        { error: 'Bio maksimal 200 karakter.' },
        { status: 400 }
      );
    }

    if (!id_user || !nama) {
      return NextResponse.json(
        { error: 'id_user dan nama wajib diisi' },
        { status: 400 }
      );
    }

    if (hasBio) {
      await pool.query(
        `UPDATE users 
         SET nama = ?, 
             no_hp = ?, 
             alamat = ?, 
             bio = ?,
             foto_profil = COALESCE(NULLIF(?, ''), foto_profil),
             foto_qris = COALESCE(NULLIF(?, ''), foto_qris)
         WHERE id_user = ?`,
        [nama.trim(), no_hp || null, alamat || null, sanitizedBio || null, foto_profil || '', foto_qris || '', id_user]
      );
    } else {
      await pool.query(
        `UPDATE users 
         SET nama = ?, 
             no_hp = ?, 
             alamat = ?, 
             foto_profil = COALESCE(NULLIF(?, ''), foto_profil),
             foto_qris = COALESCE(NULLIF(?, ''), foto_qris)
         WHERE id_user = ?`,
        [nama.trim(), no_hp || null, alamat || null, foto_profil || '', foto_qris || '', id_user]
      );
    }

    const [updated] = await pool.query(
      'SELECT id_user, nama, email, no_hp, foto_profil, foto_qris, alamat, bio, jumlah_pengikut FROM users WHERE id_user = ? LIMIT 1',
      [id_user]
    );

    return NextResponse.json({
      message: 'Profil berhasil diperbarui!',
      user: updated[0],
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memperbarui profil: ' + error.message },
      { status: 500 }
    );
  }
}