import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: AMBIL SEMUA PRODUK ====================
export async function GET() {
  try {
    const [rows] = await pool.query(`
      SELECT 
        p.id_barang AS id,
        p.id_user,
        p.nama_barang AS name,
        p.harga AS price,
        p.kondisi AS \`condition\`,
        p.deskripsi AS description,
        p.lokasi AS location,
        p.stok AS stock,
        p.status_barang AS status,
        p.tanggal_upload,
        COALESCE(c.nama_kategori, 'Lainnya') AS category,
        COALESCE(u.nama, 'Mahasiswa CWE') AS store,
        u.foto_qris AS qrisImage,
        u.foto_profil AS sellerAvatar,
        u.alamat AS sellerCity,
        (SELECT COUNT(*) FROM followers f WHERE f.id_user_diikuti = u.id_user) AS sellerFollowers,
        (
          SELECT cr.id_pembeli 
          FROM chat_rooms cr 
          WHERE cr.id_barang = p.id_barang AND cr.status_tawaran = 'sold' 
          ORDER BY cr.updated_at DESC 
          LIMIT 1
        ) AS buyerId,
        (
          SELECT pi.foto
          FROM product_images pi 
          WHERE pi.id_barang = p.id_barang 
          ORDER BY pi.id_foto ASC 
          LIMIT 1
        ) AS image
      FROM products p
      LEFT JOIN categories c ON p.id_kategori = c.id_kategori
      LEFT JOIN users u ON p.id_user = u.id_user
      WHERE p.status_barang IN ('tersedia', 'dipesan', 'terjual')
      ORDER BY p.id_barang DESC
    `);

    const formatted = rows.map((item) => ({
      ...item,
      price: Number(item.price),
      timeAgo: item.tanggal_upload
        ? new Date(item.tanggal_upload).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
          })
        : 'Baru saja',
      likes: 0,
      payment: item.qrisImage ? ['COD Kampus', 'QRIS'] : ['COD Kampus', 'Transfer Bank'],
      qrisLabel: item.qrisImage ? `QRIS ${item.store}` : '',
      image:
        item.image ||
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80',
    }));

    return NextResponse.json({ products: formatted });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat produk dari database: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== POST: TAMBAH PRODUK BARU ====================
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      id_user,
      name,
      price,
      condition,
      category,
      description,
      location,
      imageUrl,
      qrisImageUrl,
    } = body;

    if (!id_user || !name || price === undefined) {
      return NextResponse.json(
        { error: 'Data user, nama barang, dan harga wajib diisi.' },
        { status: 400 }
      );
    }

    // 1. Cari id_kategori berdasarkan nama kategori (buat otomatis jika belum ada)
    let idKategori = 1;
    if (category) {
      const [catRows] = await pool.query(
        'SELECT id_kategori FROM categories WHERE nama_kategori = ? LIMIT 1',
        [category]
      );
      if (catRows.length > 0) {
        idKategori = catRows[0].id_kategori;
      } else {
        const [newCat] = await pool.query(
          'INSERT INTO categories (nama_kategori, deskripsi) VALUES (?, ?)',
          [category, `Kategori ${category}`]
        );
        idKategori = newCat.insertId;
      }
    }

    // 2. Simpan data utama ke tabel products
    const [prodResult] = await pool.query(
      `INSERT INTO products 
        (id_user, id_kategori, nama_barang, deskripsi, harga, kondisi, lokasi, stok, status_barang) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id_user,
        idKategori,
        name.trim(),
        description || '',
        Number(price),
        condition || 'Seperti baru',
        location || 'Kampus CWE',
        1,
        'tersedia',
      ]
    );

    const newProductId = prodResult.insertId;

    // 3. Simpan URL foto barang (dari Supabase Storage) ke tabel product_images
    if (imageUrl) {
      await pool.query(
        'INSERT INTO product_images (id_barang, foto) VALUES (?, ?)',
        [newProductId, imageUrl]
      );
    }

    // 4. Jika penjual mengunggah QRIS baru, simpan ke profil users.foto_qris
    if (qrisImageUrl) {
      await pool.query('UPDATE users SET foto_qris = ? WHERE id_user = ?', [
        qrisImageUrl,
        id_user,
      ]);
    }

    return NextResponse.json({
      message: 'Produk berhasil ditayangkan ke database!',
      id_barang: newProductId,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menyimpan produk: ' + error.message },
      { status: 500 }
    );
  }
}