import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';

interface UserRow {
  id: string;
  full_name: string;
  username: string;
  password: string;
  role: 'admin' | 'worker';
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  is_demo: boolean;
}

export async function POST(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json(
      { ok: false, error: 'Supabase environment variables are not configured' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      username?: string;
      password?: string;
    };
    const username = (body.username ?? '').trim().toLowerCase();
    const password = (body.password ?? '').trim();

    if (!username || !password) {
      return NextResponse.json(
        { ok: false, error: 'Please enter both username and password.' },
        { status: 400 }
      );
    }

    const res = await supabaseFetch<UserRow[]>(
      `users?select=*&username=ilike.${encodeURIComponent(username)}&limit=1`
    );

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error ?? 'Authentication error.' },
        { status: 500 }
      );
    }

    const row = res.data?.[0];
    if (!row || row.password !== password) {
      return NextResponse.json(
        { ok: false, error: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    if (row.status !== 'active') {
      return NextResponse.json(
        {
          ok: false,
          error: 'This account is inactive. Please contact the shop admin.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: {
        id: row.id,
        fullName: row.full_name,
        username: row.username,
        password: row.password,
        role: row.role,
        status: row.status,
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
        isDemo: Boolean(row.is_demo),
      },
    });
  } catch (err) {
    console.error('POST /api/auth/login failed:', err);
    return NextResponse.json(
      { ok: false, error: 'Authentication error.' },
      { status: 500 }
    );
  }
}
