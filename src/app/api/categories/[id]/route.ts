import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Category } from '@/types/pos';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const { id } = await context.params;
  const c = (await req.json()) as Category;
  const res = await supabaseFetch(`categories?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: c.name,
      description: c.description ?? null,
      updated_at: c.updatedAt,
    }),
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, data: c });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const { id } = await context.params;
  const res = await supabaseFetch(`categories?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
