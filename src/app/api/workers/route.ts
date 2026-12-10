import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { User } from '@/types/pos';

export async function POST(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const u = (await req.json()) as User;
  const res = await supabaseFetch('users', {
    method: 'POST',
    body: JSON.stringify({
      id: u.id,
      full_name: u.fullName,
      username: u.username,
      password: u.password,
      role: u.role,
      status: u.status,
      created_at: u.createdAt,
      updated_at: u.updatedAt,
      is_demo: Boolean(u.isDemo),
    }),
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, data: u });
}
