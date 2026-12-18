import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// GET: Ambil riwayat chat CS (user) atau daftar percakapan/detail user (admin)
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_user = searchParams.get('id_user');
    const role = searchParams.get('role') || 'user';
    const target_user_id = searchParams.get('target_user_id');

    if (role === 'admin') {
      if (target_user_id) {
        const [messages] = await pool.query(
          'SELECT * FROM cs_messages WHERE id_user = ? ORDER BY created_at ASC',
          [target_user_id]
        );
        return NextResponse.json({ messages });
      }

      // Daftar semua pengguna yang pernah mengirim pesan ke CS + hitung unread dari user
      const [conversations] = await pool.query(`
        SELECT 
          m.id_user,
          u.nama,
          u.email,
          u.foto_profil,
          MAX(m.created_at) AS last_time,
          SUM(CASE WHEN m.sender_role = 'user' AND m.is_read = 0 THEN 1 ELSE 0 END) AS unread_count,
          (SELECT COALESCE(NULLIF(pesan, ''), '[Gambar Terlampir]') FROM cs_messages WHERE id_user = m.id_user ORDER BY created_at DESC LIMIT 1) AS last_message
        FROM cs_messages m
        LEFT JOIN users u ON m.id_user = u.id_user
        GROUP BY m.id_user, u.nama, u.email, u.foto_profil
        ORDER BY last_time DESC
      `);

      const totalUnread = conversations.reduce((acc, c) => acc + Number(c.unread_count || 0), 0);
      return NextResponse.json({ conversations, unreadCount: totalUnread });
    }

    if (!id_user) {
      return NextResponse.json({ messages: [], unreadCount: 0 });
    }

    const [messages] = await pool.query(
      'SELECT * FROM cs_messages WHERE id_user = ? ORDER BY created_at ASC',
      [id_user]
    );
    const unreadCount = messages.filter((m) => m.sender_role === 'admin' && Number(m.is_read) === 0).length;

    return NextResponse.json({ messages, unreadCount });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat pesan CS: ' + error.message },
      { status: 500 }
    );
  }
}

// POST: Kirim pesan atau laporan bergambar
export async function POST(request) {
  try {
    const body = await request.json();
    const { id_user, sender_role, pesan, gambar_url } = body;

    if (!id_user || (!pesan?.trim() && !gambar_url)) {
      return NextResponse.json(
        { error: 'Pesan atau gambar wajib diisi.' },
        { status: 400 }
      );
    }

    const roleValue = sender_role === 'admin' ? 'admin' : 'user';
    const [res] = await pool.query(
      'INSERT INTO cs_messages (id_user, sender_role, pesan, gambar_url, is_read) VALUES (?, ?, ?, ?, 0)',
      [id_user, roleValue, (pesan || '').trim(), gambar_url || null]
    );

    const [rows] = await pool.query('SELECT * FROM cs_messages WHERE id_cs_msg = ?', [res.insertId]);
    return NextResponse.json({ message: rows[0] });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal mengirim pesan CS: ' + error.message },
      { status: 500 }
    );
  }
}

// PATCH: Tandai pesan sudah dibaca
export async function PATCH(request) {
  try {
    const body = await request.json();
    const { id_user, reader_role } = body;

    if (!id_user) {
      return NextResponse.json({ error: 'id_user wajib diisi.' }, { status: 400 });
    }

    // Jika admin membaca, tandai pesan dari 'user'. Jika user membaca, tandai pesan dari 'admin'.
    const targetSender = reader_role === 'admin' ? 'user' : 'admin';
    await pool.query(
      'UPDATE cs_messages SET is_read = 1 WHERE id_user = ? AND sender_role = ? AND is_read = 0',
      [id_user, targetSender]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memperbarui status baca: ' + error.message },
      { status: 500 }
    );
  }
}
