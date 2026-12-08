import { NextResponse } from 'next/server';
import pool from '@/utils/db';

export async function GET() {
  try {
    const [tables] = await pool.query('SHOW TABLES');
    return NextResponse.json({
      status: 'TERHUBUNG KE TIDB CLOUD DI VERCEL!',
      jumlah_tabel: tables.length,
    });
  } catch (error) {
    return NextResponse.json(
      { status: 'GAGAL KONEK TIDB', error: error.message },
      { status: 500 }
    );
  }
}
