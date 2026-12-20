import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: AMBIL ULASAN PRODUK / LAPORAN ADMIN ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_barang = searchParams.get('id_barang');
    const id_user = searchParams.get('id_user');
    const mode = searchParams.get('mode');

    // Mode khusus Admin: daftar ulasan yang dilaporkan (status pending)
    if (mode === 'reports') {
      const [reportRows] = await pool.query(`
        SELECT
          rr.id_report,
          rr.id_ulasan,
          rr.id_user AS reporter_id,
          rr.alasan,
          rr.status,
          rr.created_at,
          COALESCE(rep.nama, 'Pengguna') AS reporterName,
          rep.email AS reporterEmail,
          r.id_user AS reviewer_id,
          r.komentar AS comment,
          r.rating,
          r.media_url,
          COALESCE(auth.nama, 'Mahasiswa CWE') AS reviewerName,
          auth.email AS reviewerEmail,
          t.id_barang,
          COALESCE(p.nama_barang, CONCAT('Produk #', t.id_barang)) AS productName,
          p.status_barang AS productStatus
        FROM review_reports rr
        JOIN reviews r ON rr.id_ulasan = r.id_ulasan
        JOIN transactions t ON r.id_transaksi = t.id_transaksi
        LEFT JOIN products p ON t.id_barang = p.id_barang
        LEFT JOIN users rep ON rr.id_user = rep.id_user
        LEFT JOIN users auth ON r.id_user = auth.id_user
        WHERE COALESCE(rr.status, 'pending') = 'pending'
        ORDER BY rr.id_report DESC
      `);
      return NextResponse.json({
        reports: reportRows,
        pendingCount: reportRows.length,
      });
    }

    let query = `
      SELECT
        r.id_ulasan AS id,
        r.id_transaksi,
        r.id_user,
        r.rating,
        r.komentar AS comment,
        r.media_url,
        r.tags,
        r.tanggal_ulasan,
        t.id_barang,
        COALESCE(u.nama, 'Mahasiswa CWE') AS reviewerName,
        u.foto_profil AS reviewerAvatar,
        (SELECT COUNT(*) FROM review_likes rl WHERE rl.id_ulasan = r.id_ulasan) AS likesCount,
        (SELECT COUNT(*) FROM review_reports rr WHERE rr.id_ulasan = r.id_ulasan AND COALESCE(rr.status, 'pending') = 'pending') AS reportsCount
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

    let likedIdsSet = new Set();
    if (id_user) {
      const [userLikes] = await pool.query(
        'SELECT id_ulasan FROM review_likes WHERE id_user = ?',
        [id_user]
      );
      likedIdsSet = new Set(userLikes.map((l) => l.id_ulasan));
    }

    const formatted = rows.map((row) => ({
      ...row,
      likesCount: Number(row.likesCount || 0),
      reportsCount: Number(row.reportsCount || 0),
      isLiked: likedIdsSet.has(row.id),
      tags: row.tags
        ? String(row.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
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

// ==================== POST: KIRIM ULASAN BARU (MAX 1x PER USER PER PRODUK) ====================
export async function POST(request) {
  try {
    const { id_user, id_barang, rating, komentar, media_url, tags } =
      await request.json();

    if (!id_user || !id_barang || !rating) {
      return NextResponse.json(
        { error: 'id_user, id_barang, dan rating wajib diisi' },
        { status: 400 }
      );
    }

    // 1. Cek apakah user sudah pernah mengulas produk ini
    const [existing] = await pool.query(
      `SELECT r.id_ulasan
       FROM reviews r
       JOIN transactions t ON r.id_transaksi = t.id_transaksi
       WHERE r.id_user = ? AND t.id_barang = ?
       LIMIT 1`,
      [id_user, id_barang]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Anda sudah memberikan ulasan untuk produk ini.' },
        { status: 409 }
      );
    }

    // 2. Cari id_transaksi milik user untuk barang ini
    const [txRows] = await pool.query(
      'SELECT id_transaksi FROM transactions WHERE id_user = ? AND id_barang = ? ORDER BY id_transaksi DESC LIMIT 1',
      [id_user, id_barang]
    );

    let idTransaksi;
    if (txRows.length > 0) {
      idTransaksi = txRows[0].id_transaksi;
    } else {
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

    const tagsStr = Array.isArray(tags) ? tags.join(', ') : tags || '';

    // 3. Simpan ulasan ke tabel reviews
    const [revRes] = await pool.query(
      'INSERT INTO reviews (id_transaksi, id_user, rating, komentar, media_url, tags) VALUES (?, ?, ?, ?, ?, ?)',
      [idTransaksi, id_user, Number(rating), komentar || '', media_url || null, tagsStr || null]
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

// ==================== PATCH: SUKAI / LAPORKAN / ABAIKAN LAPORAN ULASAN ====================
function parseReviewId(raw) {
  const cleaned = String(raw ?? '').trim().replace(/^db-rev-/i, '');
  if (!/^\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

export async function PATCH(request) {
  try {
    const { action, id_ulasan: rawIdUlasan, id_user, alasan, id_report } = await request.json();
    const id_ulasan = parseReviewId(rawIdUlasan);

    if (!action) {
      return NextResponse.json({ error: 'action wajib diisi' }, { status: 400 });
    }

    // Admin menandai laporan selesai / diabaikan tanpa menghapus ulasan
    if (action === 'dismiss_report') {
      if (!id_report && !id_ulasan) {
        return NextResponse.json(
          { error: 'id_report atau id_ulasan wajib diisi' },
          { status: 400 }
        );
      }
      if (id_report) {
        await pool.query(
          "UPDATE review_reports SET status = 'ditolak' WHERE id_report = ?",
          [id_report]
        );
      } else {
        await pool.query(
          "UPDATE review_reports SET status = 'ditolak' WHERE id_ulasan = ?",
          [id_ulasan]
        );
      }
      return NextResponse.json({ message: 'Laporan ulasan ditandai selesai/diabaikan.' });
    }

    if (!id_ulasan || !id_user) {
      return NextResponse.json(
        { error: 'id_ulasan dan id_user wajib diisi' },
        { status: 400 }
      );
    }

    if (action === 'like') {
      const [exist] = await pool.query(
        'SELECT id_like FROM review_likes WHERE id_ulasan = ? AND id_user = ? LIMIT 1',
        [id_ulasan, id_user]
      );
      let isLiked = false;
      if (exist.length > 0) {
        await pool.query(
          'DELETE FROM review_likes WHERE id_ulasan = ? AND id_user = ?',
          [id_ulasan, id_user]
        );
        isLiked = false;
      } else {
        await pool.query(
          'INSERT INTO review_likes (id_ulasan, id_user) VALUES (?, ?)',
          [id_ulasan, id_user]
        );
        isLiked = true;
      }
      const [countRows] = await pool.query(
        'SELECT COUNT(*) AS cnt FROM review_likes WHERE id_ulasan = ?',
        [id_ulasan]
      );
      return NextResponse.json({
        isLiked,
        likesCount: Number(countRows[0]?.cnt || 0),
      });
    }

    if (action === 'report') {
      const [revCheck] = await pool.query(
        'SELECT id_ulasan FROM reviews WHERE id_ulasan = ? LIMIT 1',
        [id_ulasan]
      );
      if (revCheck.length === 0) {
        return NextResponse.json(
          { error: 'Ulasan tidak ditemukan atau sudah dihapus.' },
          { status: 404 }
        );
      }

      const trimmedAlasan =
        String(alasan || '').trim().slice(0, 255) ||
        'Mengandung kata-kata kasar / tidak pantas';

      const [existRep] = await pool.query(
        'SELECT id_report FROM review_reports WHERE id_ulasan = ? AND id_user = ? LIMIT 1',
        [id_ulasan, id_user]
      );

      let reportId;
      if (existRep.length > 0) {
        reportId = existRep[0].id_report;
        await pool.query(
          "UPDATE review_reports SET alasan = ?, status = 'pending', created_at = NOW() WHERE id_report = ?",
          [trimmedAlasan, reportId]
        );
      } else {
        const [insRep] = await pool.query(
          "INSERT INTO review_reports (id_ulasan, id_user, alasan, status) VALUES (?, ?, ?, 'pending')",
          [id_ulasan, id_user, trimmedAlasan]
        );
        reportId = insRep.insertId;
      }

      return NextResponse.json({
        message: 'Laporan ulasan telah dikirim ke admin untuk ditinjau.',
        id_report: reportId,
      });
    }

    return NextResponse.json({ error: 'Aksi tidak dikenal' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memproses aksi ulasan: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== DELETE: HAPUS ULASAN (ADMIN) ====================
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_ulasan = parseReviewId(searchParams.get('id_ulasan'));
    if (!id_ulasan) {
      return NextResponse.json({ error: 'id_ulasan wajib diisi' }, { status: 400 });
    }
    await pool.query('DELETE FROM review_likes WHERE id_ulasan = ?', [id_ulasan]);
    await pool.query('DELETE FROM review_reports WHERE id_ulasan = ?', [id_ulasan]);
    const [delRes] = await pool.query('DELETE FROM reviews WHERE id_ulasan = ?', [id_ulasan]);
    if (delRes.affectedRows === 0) {
      return NextResponse.json({ error: 'Ulasan tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Ulasan berhasil dihapus.' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal menghapus ulasan: ' + error.message },
      { status: 500 }
    );
  }
}