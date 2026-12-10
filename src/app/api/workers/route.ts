import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { User } from '@/types/pos';

export async function POST(req: Request) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  try {
    const u = (await req.json()) as User;
    await pool.query(
      `INSERT INTO users (id, full_name, username, password, role, status, created_at, updated_at, is_demo)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        u.id,
        u.fullName,
        u.username,
        u.password,
        u.role,
        u.status,
        u.createdAt,
        u.updatedAt,
        Boolean(u.isDemo),
      ]
    );
    return NextResponse.json({ ok: true, data: u });
  } catch (err) {
    console.error('POST /api/workers failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create worker' }, { status: 500 });
  }
}
