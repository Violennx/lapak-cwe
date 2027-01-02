import { createClient } from '@supabase/supabase-js';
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
        COALESCE(p.jumlah_terjual, 0) AS soldCount,
        p.status_barang AS status,
        p.tanggal_upload,
        COALESCE(c.nama_kategori, 'Lainnya') AS category,
        COALESCE(u.nama, 'Mahasiswa CWE') AS store,
        u.foto_qris AS qrisImage,
        u.foto_profil AS sellerAvatar,
        u.alamat AS sellerCity,
        u.bio AS sellerBio,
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
        ) AS image,
        (
          SELECT GROUP_CONCAT(pi.foto ORDER BY pi.id_foto ASC SEPARATOR '|||')
          FROM product_images pi
          WHERE pi.id_barang = p.id_barang
        ) AS all_images
      FROM products p
      LEFT JOIN categories c ON p.id_kategori = c.id_kategori
      LEFT JOIN users u ON p.id_user = u.id_user
      WHERE p.status_barang IN ('tersedia', 'dipesan', 'terjual')
      ORDER BY p.id_barang DESC
    `);

    const formatted = rows.map((item) => {
      const defaultImage =
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80';
      const imagesArray = item.all_images
        ? item.all_images.split('|||').filter(Boolean)
        : item.image
        ? [item.image]
        : [defaultImage];

      const { all_images, ...rest } = item;

      return {
        ...rest,
        price: Number(item.price),
        soldCount: Number(item.soldCount || 0),
        isMultipleStock: String(item.description || '').toLowerCase().includes('stok tersedia lebih dari satu'),
        timeAgo: item.tanggal_upload
          ? new Date(item.tanggal_upload).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
            })
          : 'Baru saja',
        likes: 0,
        payment: item.qrisImage ? ['COD Kampus', 'QRIS'] : ['COD Kampus', 'Transfer Bank'],
        qrisLabel: item.qrisImage ? `QRIS ${item.store}` : '',
        image: imagesArray[0],
        images: imagesArray,
      };
    });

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
      imageUrls,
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

    // 3. Simpan SEMUA URL foto barang ke tabel product_images
    const urlsToSave =
      Array.isArray(imageUrls) && imageUrls.length > 0
        ? imageUrls.filter(Boolean)
        : imageUrl
        ? [imageUrl]
        : [];

    for (const url of urlsToSave) {
      await pool.query(
        'INSERT INTO product_images (id_barang, foto) VALUES (?, ?)',
        [newProductId, url]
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

// ==================== PUT: EDIT DETAIL PRODUK / UBAH STATUS ====================
export async function PUT(request) {
  try {
    const body = await request.json();
    const {
      id_barang,
      id_user,
      status_barang,
      name,
      price,
      condition,
      category,
      description,
      location,
      imageUrl,
      imageUrls,
    } = body;

    if (!id_barang || !id_user) {
      return NextResponse.json(
        { error: 'id_barang dan id_user wajib disertakan.' },
        { status: 400 }
      );
    }

    const [ownerRows] = await pool.query(
      'SELECT id_user, status_barang, stok, COALESCE(jumlah_terjual, 0) AS jumlah_terjual FROM products WHERE id_barang = ? LIMIT 1',
      [id_barang]
    );
    if (ownerRows.length === 0) {
      return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 });
    }
    if (Number(ownerRows[0].id_user) !== Number(id_user)) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki izin mengubah produk ini.' },
        { status: 403 }
      );
    }

    if (status_barang && !name) {
      const allowedStatuses = ['tersedia', 'dipesan', 'terjual'];
      const nextStatus = String(status_barang).toLowerCase();
      if (!allowedStatuses.includes(nextStatus)) {
        return NextResponse.json(
          { error: 'Status produk tidak valid.' },
          { status: 400 }
        );
      }

      const currentStatus = String(ownerRows[0].status_barang || '').toLowerCase();
      const currentSold = Number(ownerRows[0].jumlah_terjual || 0);
      let nextStock = Number(ownerRows[0].stok ?? 1);
      let nextSoldCount = currentSold;

      if (nextStatus === 'terjual') {
        nextStock = 0;
        if (currentStatus !== 'terjual') {
          nextSoldCount = currentSold + 1;
        }
      } else if (nextStatus === 'tersedia') {
        // Kembalikan ke tersedia tanpa mengubah deskripsi (tidak menyalakan stok > 1)
        // dan tetap pertahankan riwayat jumlah_terjual
        nextStock = 1;
      }

      await pool.query(
        'UPDATE products SET status_barang = ?, stok = ?, jumlah_terjual = ? WHERE id_barang = ?',
        [nextStatus, nextStock, nextSoldCount, id_barang]
      );

      return NextResponse.json({
        message: `Status produk berhasil diubah menjadi ${nextStatus}.`,
        status_barang: nextStatus,
        stock: nextStock,
        soldCount: nextSoldCount,
      });
    }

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

    await pool.query(
      `UPDATE products 
       SET id_kategori = ?, nama_barang = ?, deskripsi = ?, harga = ?, kondisi = ?, lokasi = ?
       WHERE id_barang = ?`,
      [
        idKategori,
        name.trim(),
        description || '',
        Number(price || 0),
        condition || 'Barang baru',
        location || 'Politeknik Citra Widya Edukasi',
        id_barang,
      ]
    );

    const urlsToSave =
      Array.isArray(imageUrls) && imageUrls.length > 0
        ? imageUrls.filter(Boolean)
        : imageUrl
        ? [imageUrl]
        : [];

    if (urlsToSave.length > 0) {
      await pool.query('DELETE FROM product_images WHERE id_barang = ?', [id_barang]);
      for (const url of urlsToSave) {
        await pool.query(
          'INSERT INTO product_images (id_barang, foto) VALUES (?, ?)',
          [id_barang, url]
        );
      }
    }

    return NextResponse.json({
      message: 'Detail produk berhasil diperbarui!',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memperbarui produk: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== DELETE: HAPUS SELURUH DATA PRODUK ====================
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_barang = searchParams.get('id_barang');
    const id_user = searchParams.get('id_user');

    if (!id_barang || !id_user) {
      return NextResponse.json(
        { error: 'id_barang dan id_user wajib disertakan.' },
        { status: 400 }
      );
    }

    const [ownerRows] = await pool.query(
      'SELECT id_user FROM products WHERE id_barang = ? LIMIT 1',
      [id_barang]
    );
    if (ownerRows.length === 0) {
      return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 });
    }
    const [reqUserRows] = await pool.query(
      'SELECT role FROM users WHERE id_user = ? LIMIT 1',
      [id_user]
    );
    const isAdmin = reqUserRows.length > 0 && reqUserRows[0].role === 'admin';

    if (Number(ownerRows[0].id_user) !== Number(id_user) && !isAdmin) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki izin menghapus produk ini.' },
        { status: 403 }
      );
    }

    // 1. Ambil URL foto dari product_images sebelum dihapus agar file fisik di Supabase ikut terhapus
    const [imgRows] = await pool.query(
      'SELECT foto FROM product_images WHERE id_barang = ?',
      [id_barang]
    ).catch(() => [[]]);

    const filePaths = [];
    for (const row of imgRows || []) {
      if (row.foto && row.foto.includes('/product-images/')) {
        const path = row.foto.split('/product-images/')[1].split('?')[0];
        if (path) filePaths.push(decodeURIComponent(path));
      }
    }

    // 2. Hapus file fisik di Supabase Storage (jika ada)
    if (filePaths.length > 0 && process.env.NEXT_PUBLIC_SUPABASE_URL) {
      try {
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, supabaseKey);
        await sb.storage.from('product-images').remove(filePaths);
      } catch (sbErr) {
        console.error('Gagal menghapus file di Supabase Storage:', sbErr);
      }
    }

    // 3. Hapus seluruh relasi data produk di database
    await pool.query('DELETE FROM product_analytics WHERE id_barang = ?', [id_barang]).catch(() => {});
    await pool.query('DELETE FROM reviews WHERE id_barang = ?', [id_barang]).catch(() => {});
    await pool.query('DELETE FROM keranjang WHERE id_barang = ?', [id_barang]).catch(() => {});
    await pool.query('DELETE FROM favorites WHERE id_barang = ?', [id_barang]).catch(() => {});
    await pool.query('DELETE FROM offers WHERE id_barang = ?', [id_barang]).catch(() => {});
    await pool
      .query(
        'DELETE FROM chat_messages WHERE id_room IN (SELECT id_room FROM chat_rooms WHERE id_barang = ?)',
        [id_barang]
      )
      .catch(() => {});
    await pool.query('DELETE FROM chat_rooms WHERE id_barang = ?', [id_barang]).catch(() => {});
    await pool.query('DELETE FROM product_images WHERE id_barang = ?', [id_barang]).catch(() => {});

    // 4. Hapus produk utama (tanpa AND id_user karena izin owner/admin sudah divalidasi di atas)
    await pool.query('DELETE FROM products WHERE id_barang = ?', [id_barang]);

    return NextResponse.json({
      message: 'Produk dan seluruh datanya berhasil dihapus.',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menghapus produk: ' + error.message },
      { status: 500 }
    );
  }
}
