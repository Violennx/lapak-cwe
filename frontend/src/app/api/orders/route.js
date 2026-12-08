import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: RIWAYAT PEMBELIAN USER ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_user = searchParams.get('id_user');

    if (!id_user) {
      return NextResponse.json({ orders: [] });
    }

    const [rows] = await pool.query(
      `SELECT 
        t.id_transaksi AS id,
        t.jumlah,
        t.total_harga,
        t.metode_pembayaran AS payment,
        t.status_transaksi AS status,
        t.tanggal_transaksi,
        p.id_barang,
        p.nama_barang,
        COALESCE(u.nama, 'Mahasiswa CWE') AS store,
        u.foto_qris AS qrisImage,
        COALESCE(c.alamat_cod, p.lokasi, 'Kampus CWE') AS location,
        (
          SELECT pi.foto 
          FROM product_images pi 
          WHERE pi.id_barang = p.id_barang 
          ORDER BY pi.id_foto ASC 
          LIMIT 1
        ) AS image
      FROM transactions t
      JOIN products p ON t.id_barang = p.id_barang
      LEFT JOIN users u ON p.id_user = u.id_user
      LEFT JOIN cod c ON c.id_transaksi = t.id_transaksi
      WHERE t.id_user = ?
      ORDER BY t.id_transaksi DESC`,
      [id_user]
    );

    const formattedOrders = rows.map((row) => ({
      id: row.id,
      payment: row.payment || 'COD Kampus',
      location: row.location,
      status: row.status,
      date: row.tanggal_transaksi
        ? new Date(row.tanggal_transaksi).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })
        : 'Baru saja',
      product: {
        id: row.id_barang,
        name: row.jumlah > 1 ? `${row.nama_barang} (${row.jumlah}x)` : row.nama_barang,
        price: Number(row.total_harga),
        store: row.store,
        qrisImage: row.qrisImage || '',
        image:
          row.image ||
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80',
      },
    }));

    return NextResponse.json({ orders: formattedOrders });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat riwayat pesanan: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== POST: BUAT TRANSAKSI (CHECKOUT LANGSUNG / KERANJANG) ====================
export async function POST(request) {
  try {
    const body = await request.json();
    const { id_user, items, payment, location, fromCart = false } = body;

    if (!id_user || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Data pembeli atau item pesanan tidak lengkap.' },
        { status: 400 }
      );
    }

    const createdIds = [];

    for (const item of items) {
      const qty = Number(item.quantity || 1);
      const totalHarga = Number(item.price) * qty;

      // 1. Masukkan ke tabel transactions
      const [txRes] = await pool.query(
        `INSERT INTO transactions 
          (id_barang, id_user, jumlah, total_harga, metode_pembayaran, status_transaksi) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [item.id_barang, id_user, qty, totalHarga, payment || 'COD Kampus', 'pending']
      );

      const newTxId = txRes.insertId;
      createdIds.push(newTxId);

      // 2. Masukkan jadwal/lokasi pertemuan ke tabel cod
      await pool.query(
        `INSERT INTO cod (id_transaksi, id_barang, alamat_cod, total_cod, status_cod) 
         VALUES (?, ?, ?, ?, ?)`,
        [newTxId, item.id_barang, location || 'Kantin Utama Kampus', totalHarga, 'menunggu']
      );
    }

    // 3. Jika checkout berasal dari keranjang, tandai keranjang aktif menjadi 'checkout'
    if (fromCart) {
      await pool.query(
        "UPDATE keranjang SET status_keranjang = 'checkout' WHERE id_user = ? AND status_keranjang = 'aktif'",
        [id_user]
      );
    }

    return NextResponse.json({
      message: 'Transaksi berhasil disimpan ke database!',
      transaction_ids: createdIds,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memproses transaksi: ' + error.message },
      { status: 500 }
    );
  }
}