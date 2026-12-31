import { NextResponse } from 'next/server';
import pool from '@/utils/db';

// ==================== GET: AMBIL DAFTAR ROOM & ISI PESAN ====================
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id_user = searchParams.get('id_user');
    const id_room = searchParams.get('id_room');

    if (!id_user) {
      return NextResponse.json({ rooms: [], messages: [] });
    }

    // Ambil semua ruang chat milik user (baik sebagai pembeli maupun penjual)
    const [rooms] = await pool.query(
      `SELECT 
        r.*,
        p.nama_barang,
        p.harga AS harga_produk,
        p.status_barang,
        p.lokasi AS lokasi_produk,
        p.kondisi AS kondisi_produk,
        (
          SELECT pi.foto 
          FROM product_images pi 
          WHERE pi.id_barang = r.id_barang 
          ORDER BY pi.id_foto ASC 
          LIMIT 1
        ) AS foto_produk,
        pembeli.nama AS nama_pembeli,
        pembeli.foto_profil AS avatar_pembeli,
        pembeli.alamat AS kota_pembeli,
        penjual.nama AS nama_penjual,
        penjual.foto_profil AS avatar_penjual,
        penjual.alamat AS kota_penjual,
        (
          SELECT m.isi_pesan 
          FROM chat_messages m 
          WHERE m.id_room = r.id_room 
          ORDER BY m.id_pesan DESC 
          LIMIT 1
        ) AS last_message,
        (
          SELECT m.created_at 
          FROM chat_messages m 
          WHERE m.id_room = r.id_room 
          ORDER BY m.id_pesan DESC 
          LIMIT 1
        ) AS last_time,
        (
          SELECT COUNT(*) 
          FROM chat_messages m 
          WHERE m.id_room = r.id_room 
            AND m.id_pengirim != ? 
            AND m.dibaca = 0
        ) AS unread_count
      FROM chat_rooms r
      LEFT JOIN products p ON r.id_barang = p.id_barang
      LEFT JOIN users pembeli ON r.id_pembeli = pembeli.id_user
      LEFT JOIN users penjual ON r.id_penjual = penjual.id_user
      WHERE r.id_pembeli = ? OR r.id_penjual = ?
      ORDER BY r.updated_at DESC`,
      [id_user, id_user, id_user]
    );

    let messages = [];
    if (id_room) {
      // Tandai pesan dari lawan bicara sebagai sudah dibaca
      await pool.query(
        'UPDATE chat_messages SET dibaca = 1 WHERE id_room = ? AND id_pengirim != ? AND dibaca = 0',
        [id_room, id_user]
      );

      const [msgRows] = await pool.query(
        `SELECT 
          m.*,
          u.nama AS nama_pengirim,
          u.foto_profil AS avatar_pengirim
        FROM chat_messages m
        LEFT JOIN users u ON m.id_pengirim = u.id_user
        WHERE m.id_room = ?
        ORDER BY m.id_pesan ASC`,
        [id_room]
      );
      messages = msgRows;
    }

    return NextResponse.json({ rooms, messages });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memuat data chat: ' + error.message },
      { status: 500 }
    );
  }
}

// ==================== POST: INISIALISASI ROOM, KIRIM PESAN & AKSI TRANSAKSI ====================
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      action = 'send_message',
      id_room,
      id_pembeli,
      id_penjual,
      id_barang,
      id_pengirim,
      isi_pesan,
      nominal_tawaran,
      initial_text,
    } = body;

    // 1. BUKA ATAU BUAT RUANG CHAT BARU
    if (action === 'init_room') {
      if (!id_pembeli || !id_penjual) {
        return NextResponse.json(
          { error: 'id_pembeli dan id_penjual wajib diisi' },
          { status: 400 }
        );
      }

      if (Number(id_pembeli) === Number(id_penjual)) {
        return NextResponse.json(
          { error: 'Tidak dapat mengirim chat ke lapak sendiri' },
          { status: 400 }
        );
      }

      // Jika id_barang kosong (misal klik dari Profil Penjual), ambil produk terbaru milik penjual
      let targetBarangId = id_barang || null;
      if (!targetBarangId) {
        const [latestProd] = await pool.query(
          'SELECT id_barang FROM products WHERE id_user = ? ORDER BY id_barang DESC LIMIT 1',
          [id_penjual]
        );
        if (latestProd.length > 0) {
          targetBarangId = latestProd[0].id_barang;
        }
      }

      // Cek apakah room sudah ada untuk pasangan pembeli-penjual-barang ini
      const [existing] = await pool.query(
        targetBarangId
          ? 'SELECT * FROM chat_rooms WHERE id_pembeli = ? AND id_penjual = ? AND id_barang = ? LIMIT 1'
          : 'SELECT * FROM chat_rooms WHERE id_pembeli = ? AND id_penjual = ? AND id_barang IS NULL LIMIT 1',
        targetBarangId ? [id_pembeli, id_penjual, targetBarangId] : [id_pembeli, id_penjual]
      );

      let roomId;
      if (existing.length > 0) {
        roomId = existing[0].id_room;
      } else {
        const [ins] = await pool.query(
          'INSERT INTO chat_rooms (id_barang, id_pembeli, id_penjual) VALUES (?, ?, ?)',
          [targetBarangId, id_pembeli, id_penjual]
        );
        roomId = ins.insertId;

        if (initial_text) {
          await pool.query(
            `INSERT INTO chat_messages (id_room, id_pengirim, tipe_pesan, isi_pesan) 
             VALUES (?, ?, 'text', ?)`,
            [roomId, id_pembeli, initial_text]
          );
        }
      }

      return NextResponse.json({ id_room: roomId });
    }

    if (!id_room || !id_pengirim) {
      return NextResponse.json(
        { error: 'id_room dan id_pengirim wajib diisi' },
        { status: 400 }
      );
    }

    const [roomRows] = await pool.query(
      'SELECT * FROM chat_rooms WHERE id_room = ? LIMIT 1',
      [id_room]
    );
    if (roomRows.length === 0) {
      return NextResponse.json({ error: 'Ruang chat tidak ditemukan' }, { status: 404 });
    }
    const room = roomRows[0];

    // 2. KIRIM PESAN TEKS BIASA
    if (action === 'send_message') {
      if (!isi_pesan?.trim()) {
        return NextResponse.json({ error: 'Pesan tidak boleh kosong' }, { status: 400 });
      }
      await pool.query(
        `INSERT INTO chat_messages (id_room, id_pengirim, tipe_pesan, isi_pesan) 
         VALUES (?, ?, 'text', ?)`,
        [id_room, id_pengirim, isi_pesan.trim()]
      );
      await pool.query('UPDATE chat_rooms SET updated_at = NOW() WHERE id_room = ?', [id_room]);
      return NextResponse.json({ success: true });
    }

    // 3. PEMBELI MEMBUAT PENAWARAN (MAKE OFFER)
    if (action === 'make_offer') {
      const nominal = Number(nominal_tawaran);
      if (!nominal || nominal <= 0) {
        return NextResponse.json({ error: 'Nominal penawaran tidak valid' }, { status: 400 });
      }
      await pool.query(
        `UPDATE chat_rooms 
         SET harga_tawaran = ?, status_tawaran = 'pending', updated_at = NOW() 
         WHERE id_room = ?`,
        [nominal, id_room]
      );
      await pool.query(
        `INSERT INTO chat_messages (id_room, id_pengirim, tipe_pesan, isi_pesan, nominal_tawaran) 
         VALUES (?, ?, 'offer', ?, ?)`,
        [
          id_room,
          id_pengirim,
          isi_pesan?.trim() || `Membuat tawaran Rp ${nominal.toLocaleString('id-ID')}`,
          nominal,
        ]
      );
      return NextResponse.json({ success: true });
    }

    // 4. PENJUAL MENERIMA TAWARAN (ACCEPT OFFER -> STATUS BARANG: DIPESAN / RESERVED)
    if (action === 'accept_offer') {
      const nominal = Number(room.harga_tawaran || 0);
      await pool.query(
        `UPDATE chat_rooms SET status_tawaran = 'accepted', updated_at = NOW() WHERE id_room = ?`,
        [id_room]
      );
      if (room.id_barang) {
        const [prodRows] = await pool.query(
          `SELECT deskripsi FROM products WHERE id_barang = ? LIMIT 1`,
          [room.id_barang]
        );
        const isMultipleStock =
          prodRows.length > 0 &&
          String(prodRows[0].deskripsi || '')
            .toLowerCase()
            .includes('stok tersedia lebih dari satu');
        if (!isMultipleStock) {
          await pool.query(
            `UPDATE products SET status_barang = 'dipesan' WHERE id_barang = ?`,
            [room.id_barang]
          );
        }
      }
      await pool.query(
        `INSERT INTO chat_messages (id_room, id_pengirim, tipe_pesan, isi_pesan, nominal_tawaran) 
         VALUES (?, ?, 'accept_offer', ?, ?)`,
        [id_room, id_pengirim, `Menerima tawaran Rp ${nominal.toLocaleString('id-ID')}`, nominal]
      );
      return NextResponse.json({ success: true });
    }

    // 5. PENJUAL MENOLAK TAWARAN (REJECT OFFER)
    if (action === 'reject_offer') {
      const nominal = Number(room.harga_tawaran || 0);
      await pool.query(
        `UPDATE chat_rooms SET status_tawaran = 'rejected', updated_at = NOW() WHERE id_room = ?`,
        [id_room]
      );
      await pool.query(
        `INSERT INTO chat_messages (id_room, id_pengirim, tipe_pesan, isi_pesan, nominal_tawaran) 
         VALUES (?, ?, 'reject_offer', ?, ?)`,
        [id_room, id_pengirim, `Menolak tawaran Rp ${nominal.toLocaleString('id-ID')}`, nominal]
      );
      return NextResponse.json({ success: true });
    }

    // 6. BATAL COD / BATALKAN PESANAN (KEMBALIKAN STATUS BARANG KE TERSEDIA)
    if (action === 'cancel_offer') {
      await pool.query(
        `UPDATE chat_rooms SET status_tawaran = 'cancelled', updated_at = NOW() WHERE id_room = ?`,
        [id_room]
      );
      if (room.id_barang) {
        await pool.query(
          `UPDATE products SET status_barang = 'tersedia' WHERE id_barang = ?`,
          [room.id_barang]
        );
      }
      await pool.query(
        `INSERT INTO chat_messages (id_room, id_pengirim, tipe_pesan, isi_pesan) 
         VALUES (?, ?, 'cancel_offer', 'Transaksi COD dibatalkan. Status barang kembali Tersedia.')`,
        [id_room, id_pengirim]
      );
      return NextResponse.json({ success: true });
    }

    // 7. PENJUAL TANDAI TERJUAL (MARK AS SOLD -> BUKA FITUR ULASAN)
    if (action === 'mark_sold') {
      const [prevRoomRows] = await pool.query(
        `SELECT status_tawaran FROM chat_rooms WHERE id_room = ? LIMIT 1`,
        [id_room]
      );
      const alreadySoldRoom = prevRoomRows[0]?.status_tawaran === 'sold';
      await pool.query(
        `UPDATE chat_rooms SET status_tawaran = 'sold', updated_at = NOW() WHERE id_room = ?`,
        [id_room]
      );
      if (room.id_barang && !alreadySoldRoom) {
        const [prodRows] = await pool.query(
          `SELECT deskripsi FROM products WHERE id_barang = ? LIMIT 1`,
          [room.id_barang]
        );
        const isMultipleStock =
          prodRows.length > 0 &&
          String(prodRows[0].deskripsi || '')
            .toLowerCase()
            .includes('stok tersedia lebih dari satu');
        if (isMultipleStock) {
          await pool.query(
            `UPDATE products SET status_barang = 'tersedia', stok = 1, jumlah_terjual = COALESCE(jumlah_terjual, 0) + 1 WHERE id_barang = ?`,
            [room.id_barang]
          );
        } else {
          await pool.query(
            `UPDATE products SET status_barang = 'terjual', stok = 0, jumlah_terjual = COALESCE(jumlah_terjual, 0) + 1 WHERE id_barang = ?`,
            [room.id_barang]
          );
        }
      }
      await pool.query(
        `INSERT INTO chat_messages (id_room, id_pengirim, tipe_pesan, isi_pesan) 
         VALUES (?, ?, 'mark_sold', 'Barang telah terjual! Silakan tinggalkan ulasan transaksi.')`,
        [id_room, id_pengirim]
      );
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Aksi tidak dikenal' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Gagal memproses aksi chat: ' + error.message },
      { status: 500 }
    );
  }
}