import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { User } from '@/types/pos';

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
    const u = (await req.json()) as User;
    await pool.query(
      `UPDATE users
       SET full_name = $2, username = $3, password = $4, status = $5, updated_at = $6
       WHERE id = $1`,
      [id, u.fullName, u.username, u.password, u.status, u.updatedAt]
    );
    return NextResponse.json({ ok: true, data: u });
  } catch (err) {
    console.error('PATCH /api/workers/[id] failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update worker' }, { status: 500 });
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
    await pool.query(`DELETE FROM users WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/workers/[id] failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to delete worker' }, { status: 500 });
  }
}
