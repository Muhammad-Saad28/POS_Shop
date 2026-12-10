import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { Category } from '@/types/pos';

export async function POST(req: Request) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  try {
    const c = (await req.json()) as Category;
    await pool.query(
      `INSERT INTO categories (id, name, description, created_at, updated_at, is_demo)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [c.id, c.name, c.description ?? null, c.createdAt, c.updatedAt, Boolean(c.isDemo)]
    );
    return NextResponse.json({ ok: true, data: c });
  } catch (err) {
    console.error('POST /api/categories failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create category' }, { status: 500 });
  }
}
