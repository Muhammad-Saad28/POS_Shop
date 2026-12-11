import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const { id } = await context.params;
  const res = await supabaseFetch(`sales?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
