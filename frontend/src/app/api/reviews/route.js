import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: AMBIL ULASAN PRODUK / USER ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_barang = searchParams.get('id_barang');

    let query = `
      SELECT 
        r.id_ulasan AS id,
        r.id_transaksi,
        r.id_user,
        r.rating,
        r.komentar AS comment,
        r.tanggal_ulasan,
        t.id_barang,
        COALESCE(u.nama, 'Mahasiswa CWE') AS reviewerName,
        u.foto_profil AS reviewerAvatar
      FROM reviews r
      JOIN transactions t ON r.id_transaksi = t.id_transaksi
      LEFT JOIN users u ON r.id_user = u.id_user
    `;
    const params = [];

    if (id_barang) {
      query += ' WHERE t.id_barang = ?';
      params.push(id_barang);
    }

    query += ' ORDER BY r.id_ulasan DESC';

    const [rows] = await pool.query(query, params);

    const formatted = rows.map((row) => ({
      ...row,
      date: row.tanggal_ulasan
        ? new Date(row.tanggal_ulasan).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        : 'Baru saja',
    }));

    return NextResponse.json({ reviews: formatted });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat ulasan: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== POST: KIRIM ULASAN BARU ====================
export async function POST(request) {
  try {
    const { id_user, id_barang, rating, komentar } = await request.json();

    if (!id_user || !id_barang || !rating) {
      return NextResponse.json(
        { error: 'id_user, id_barang, dan rating wajib diisi' },
        { status: 400 }
      );
    }

    // 1. Cari id_transaksi milik user untuk barang ini
    const [txRows] = await pool.query(
      'SELECT id_transaksi FROM transactions WHERE id_user = ? AND id_barang = ? ORDER BY id_transaksi DESC LIMIT 1',
      [id_user, id_barang]
    );

    let idTransaksi;
    if (txRows.length > 0) {
      idTransaksi = txRows[0].id_transaksi;
    } else {
      // Jika belum tercatat transaksi, buat record transaksi selesai otomatis agar relasi FK valid
      const [prodRows] = await pool.query(
        'SELECT harga FROM products WHERE id_barang = ? LIMIT 1',
        [id_barang]
      );
      const harga = prodRows[0]?.harga || 0;
      const [newTx] = await pool.query(
        `INSERT INTO transactions (id_barang, id_user, jumlah, total_harga, metode_pembayaran, status_transaksi) 
         VALUES (?, ?, 1, ?, 'COD Kampus', 'selesai')`,
        [id_barang, id_user, harga]
      );
      idTransaksi = newTx.insertId;
    }

    // 2. Simpan ulasan ke tabel reviews
    const [revRes] = await pool.query(
      'INSERT INTO reviews (id_transaksi, id_user, rating, komentar) VALUES (?, ?, ?, ?)',
      [idTransaksi, id_user, Number(rating), komentar || '']
    );

    return NextResponse.json({
      message: 'Ulasan berhasil disimpan!',
      id_ulasan: revRes.insertId,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menyimpan ulasan: ' + error.message },
      { status: 500 }
    );
  }
}