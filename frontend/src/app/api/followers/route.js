import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: DAFTAR USER YANG DIIKUTI ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_user = searchParams.get('id_user');

    if (!id_user) {
      return NextResponse.json({ following: [] });
    }

    const [rows] = await pool.query(
      `SELECT f.id_user_diikuti, u.nama, u.foto_profil, u.alamat, u.jumlah_pengikut
       FROM followers f
       JOIN users u ON f.id_user_diikuti = u.id_user
       WHERE f.id_user = ?`,
      [id_user]
    );

    return NextResponse.json({ following: rows });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat daftar mengikuti: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== POST: TOGGLE FOLLOW / UNFOLLOW ====================
export async function POST(request) {
  try {
    const { id_user, id_user_diikuti } = await request.json();

    if (!id_user || !id_user_diikuti) {
      return NextResponse.json(
        { error: 'id_user dan id_user_diikuti wajib diisi' },
        { status: 400 }
      );
    }

    if (Number(id_user) === Number(id_user_diikuti)) {
      return NextResponse.json(
        { error: 'Tidak dapat mengikuti akun sendiri' },
        { status: 400 }
      );
    }

    const [existing] = await pool.query(
      'SELECT 1 FROM followers WHERE id_user = ? AND id_user_diikuti = ? LIMIT 1',
      [id_user, id_user_diikuti]
    );

    let isFollowing = false;

    if (existing.length > 0) {
      // Unfollow
      await pool.query(
        'DELETE FROM followers WHERE id_user = ? AND id_user_diikuti = ?',
        [id_user, id_user_diikuti]
      );
      await pool.query(
        'UPDATE users SET jumlah_pengikut = GREATEST(jumlah_pengikut - 1, 0) WHERE id_user = ?',
        [id_user_diikuti]
      );
      isFollowing = false;
    } else {
      // Follow
      await pool.query(
        'INSERT INTO followers (id_user, id_user_diikuti) VALUES (?, ?)',
        [id_user, id_user_diikuti]
      );
      await pool.query(
        'UPDATE users SET jumlah_pengikut = jumlah_pengikut + 1 WHERE id_user = ?',
        [id_user_diikuti]
      );
      isFollowing = true;
    }

    const [countRows] = await pool.query(
      'SELECT jumlah_pengikut FROM users WHERE id_user = ? LIMIT 1',
      [id_user_diikuti]
    );

    return NextResponse.json({
      isFollowing,
      jumlah_pengikut: countRows[0]?.jumlah_pengikut ?? 0,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memproses follow: ' + error.message },
      { status: 500 }
    );
  }
}