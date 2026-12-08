import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: AMBIL KERANJANG USER ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_user = searchParams.get('id_user');

    if (!id_user) {
      return NextResponse.json({ cart: [] });
    }

    const [rows] = await pool.query(
      `SELECT 
        k.id_keranjang,
        k.jumlah AS quantity,
        p.id_barang AS id,
        p.nama_barang AS name,
        p.harga AS price,
        p.kondisi AS \`condition\`,
        COALESCE(u.nama, 'Mahasiswa CWE') AS store,
        u.foto_qris AS qrisImage,
        (
          SELECT pi.foto 
          FROM product_images pi 
          WHERE pi.id_barang = p.id_barang 
          ORDER BY pi.id_foto ASC 
          LIMIT 1
        ) AS image
      FROM keranjang k
      JOIN products p ON k.id_barang = p.id_barang
      LEFT JOIN users u ON p.id_user = u.id_user
      WHERE k.id_user = ? AND k.status_keranjang = 'aktif'
      ORDER BY k.id_keranjang DESC`,
      [id_user]
    );

    const formattedCart = rows.map((row) => ({
      id_keranjang: row.id_keranjang,
      quantity: row.quantity,
      product: {
        id: row.id,
        name: row.name,
        price: Number(row.price),
        condition: row.condition,
        store: row.store,
        qrisImage: row.qrisImage || '',
        qrisLabel: row.qrisImage ? `QRIS ${row.store}` : '',
        image:
          row.image ||
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80',
      },
    }));

    return NextResponse.json({ cart: formattedCart });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat keranjang: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== POST: TAMBAH KE KERANJANG ====================
export async function POST(request) {
  try {
    const { id_user, id_barang, jumlah = 1 } = await request.json();

    if (!id_user || !id_barang) {
      return NextResponse.json(
        { error: 'id_user dan id_barang wajib diisi' },
        { status: 400 }
      );
    }

    // Cek apakah produk sudah ada di keranjang aktif user
    const [existing] = await pool.query(
      "SELECT id_keranjang, jumlah FROM keranjang WHERE id_user = ? AND id_barang = ? AND status_keranjang = 'aktif' LIMIT 1",
      [id_user, id_barang]
    );

    if (existing.length > 0) {
      await pool.query(
        'UPDATE keranjang SET jumlah = jumlah + ? WHERE id_keranjang = ?',
        [jumlah, existing[0].id_keranjang]
      );
    } else {
      await pool.query(
        "INSERT INTO keranjang (id_user, id_barang, jumlah, status_keranjang) VALUES (?, ?, ?, 'aktif')",
        [id_user, id_barang, jumlah]
      );
    }

    return NextResponse.json({ message: 'Produk ditambahkan ke keranjang' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menambah ke keranjang: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== PUT: UPDATE JUMLAH ITEM ====================
export async function PUT(request) {
  try {
    const { id_user, id_barang, jumlah } = await request.json();

    if (jumlah <= 0) {
      await pool.query(
        "DELETE FROM keranjang WHERE id_user = ? AND id_barang = ? AND status_keranjang = 'aktif'",
        [id_user, id_barang]
      );
    } else {
      await pool.query(
        "UPDATE keranjang SET jumlah = ? WHERE id_user = ? AND id_barang = ? AND status_keranjang = 'aktif'",
        [jumlah, id_user, id_barang]
      );
    }

    return NextResponse.json({ message: 'Jumlah keranjang diperbarui' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal update keranjang: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== DELETE: HAPUS ITEM / KOSONGKAN ====================
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_user = searchParams.get('id_user');
    const id_barang = searchParams.get('id_barang');

    if (id_barang) {
      await pool.query(
        "DELETE FROM keranjang WHERE id_user = ? AND id_barang = ? AND status_keranjang = 'aktif'",
        [id_user, id_barang]
      );
    } else if (id_user) {
      await pool.query(
        "DELETE FROM keranjang WHERE id_user = ? AND status_keranjang = 'aktif'",
        [id_user]
      );
    }

    return NextResponse.json({ message: 'Item keranjang dihapus' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menghapus keranjang: ' + error.message },
      { status: 500 }
    );
  }
}