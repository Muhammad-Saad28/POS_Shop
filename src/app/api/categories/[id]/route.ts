import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { Category } from '@/types/pos';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  try {
    const { id } = await context.params;
    const c = (await req.json()) as Category;
    await pool.query(
      `UPDATE categories SET name = $2, description = $3, updated_at = $4 WHERE id = $1`,
      [id, c.name, c.description ?? null, c.updatedAt]
    );
    return NextResponse.json({ ok: true, data: c });
  } catch (err) {
    console.error('PATCH /api/categories/[id] failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  try {
    const { id } = await context.params;
    await pool.query(`DELETE FROM categories WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/categories/[id] failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to delete category' }, { status: 500 });
  }
}
