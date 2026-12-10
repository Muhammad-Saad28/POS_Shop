import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Category } from '@/types/pos';

export async function POST(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const c = (await req.json()) as Category;
  const res = await supabaseFetch('categories', {
    method: 'POST',
    body: JSON.stringify({
      id: c.id,
      name: c.name,
      description: c.description ?? null,
      created_at: c.createdAt,
      updated_at: c.updatedAt,
      is_demo: Boolean(c.isDemo),
    }),
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, data: c });
}
