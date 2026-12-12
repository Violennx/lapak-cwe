import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== POST: CATAT IMPRESI / KLIK PRODUK ====================
export async function POST(request) {
  try {
    const { id_barang, id_viewer, event_type } = await request.json();

    if (!id_barang || !['impression', 'click'].includes(event_type)) {
      return NextResponse.json({ error: 'Parameter tidak valid' }, { status: 400 });
    }

    // Pastikan pemilik barang tidak menambah statistik iklannya sendiri
    const [prodRows] = await pool.query(
      'SELECT id_user FROM products WHERE id_barang = ? LIMIT 1',
      [id_barang]
    );
    if (prodRows.length === 0) {
      return NextResponse.json({ skipped: true });
    }
    if (id_viewer && Number(prodRows[0].id_user) === Number(id_viewer)) {
      return NextResponse.json({ skipped: 'owner' });
    }

    await pool.query(
      'INSERT INTO product_analytics (id_barang, id_viewer, event_type) VALUES (?, ?, ?)',
      [id_barang, id_viewer || null, event_type]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal mencatat statistik: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== GET: AMBIL RINCIAN STATISTIK IKLAN ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_barang = searchParams.get('id_barang');
    const range = searchParams.get('range') || '7d'; // '7d', '30d', 'today', atau 'YYYY-MM-DD'

    if (!id_barang) {
      return NextResponse.json({ error: 'id_barang wajib diisi' }, { status: 400 });
    }

    // Tentukan filter waktu SQL berdasarkan pilihan dropdown
    let dateCondition = 'DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)';
    let chatDateCondition = 'DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)';
    let daysCount = 7;

    if (range === '30d') {
      dateCondition = 'DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)';
      chatDateCondition = 'DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)';
      daysCount = 30;
    } else if (range === 'today') {
      dateCondition = 'DATE(created_at) = CURDATE()';
      chatDateCondition = 'DATE(created_at) = CURDATE()';
      daysCount = 1;
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(range)) {
      dateCondition = 'DATE(created_at) = ?';
      chatDateCondition = 'DATE(created_at) = ?';
      daysCount = 1;
    }

    const queryParams = /^\d{4}-\d{2}-\d{2}$/.test(range)
      ? [id_barang, range]
      : [id_barang];

    // 1. Total Impresi & Klik dalam rentang terpilih
    const [summaryRows] = await pool.query(
      `SELECT 
        SUM(CASE WHEN event_type = 'impression' THEN 1 ELSE 0 END) AS totalImpressions,
        SUM(CASE WHEN event_type = 'click' THEN 1 ELSE 0 END) AS totalClicks
       FROM product_analytics
       WHERE id_barang = ? AND ${dateCondition}`,
      queryParams
    );

    // 2. Total Obrolan (chat_rooms) dalam rentang terpilih
    const [chatRows] = await pool.query(
      `SELECT COUNT(*) AS totalChats
       FROM chat_rooms
       WHERE id_barang = ? AND ${chatDateCondition}`,
      queryParams
    );

    // 3. Data grafik harian (Impresi & Klik per tanggal)
    const [dailyRows] = await pool.query(
      `SELECT 
        DATE_FORMAT(created_at, '%Y-%m-%d') AS tgl,
        SUM(CASE WHEN event_type = 'impression' THEN 1 ELSE 0 END) AS impressions,
        SUM(CASE WHEN event_type = 'click' THEN 1 ELSE 0 END) AS clicks
       FROM product_analytics
       WHERE id_barang = ? AND ${dateCondition}
       GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
       ORDER BY tgl ASC`,
      queryParams
    );

    const dailyMap = {};
    dailyRows.forEach((r) => {
      dailyMap[r.tgl] = {
        impressions: Number(r.impressions || 0),
        clicks: Number(r.clicks || 0),
      };
    });

    // Susun deret tanggal lengkap agar hari yang 0 tetap tampil rapi di grafik
    const chartData = [];
    const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(range) ? new Date(range) : new Date();

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const isoDate = d.toISOString().split('T')[0];
      const dayNum = String(d.getDate()).padStart(2, '0');
      const monthShort = d.toLocaleDateString('id-ID', { month: 'short' });

      chartData.push({
        date: isoDate,
        label: i === 0 && range !== '30d' && !/^\d{4}-\d{2}-\d{2}$/.test(range)
          ? 'Hari ini'
          : i === daysCount - 1
          ? `${monthShort} ${dayNum}`
          : dayNum,
        fullLabel: i === 0 ? 'Hari ini' : `${dayNum} ${monthShort}`,
        impressions: dailyMap[isoDate]?.impressions || 0,
        clicks: dailyMap[isoDate]?.clicks || 0,
      });
    }

    return NextResponse.json({
      impressions: Number(summaryRows[0]?.totalImpressions || 0),
      clicks: Number(summaryRows[0]?.totalClicks || 0),
      chats: Number(chatRows[0]?.totalChats || 0),
      chartData,
      updatedAt: new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).toLowerCase(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat statistik: ' + error.message },
      { status: 500 }
    );
  }
}