import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export async function POST(req: Request) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json(
      { ok: false, error: 'DATABASE_URL is not configured' },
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

    const res = await pool.query(
      `SELECT id, full_name, username, password, role, status, created_at, updated_at, is_demo
       FROM users
       WHERE LOWER(username) = $1
       LIMIT 1`,
      [username]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid username or password.' },
        { status: 401 }
      );
    }

    const row = res.rows[0];
    if (row.password !== password) {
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
