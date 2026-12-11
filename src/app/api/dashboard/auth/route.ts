import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';

function hashPassword(plain: string): string {
  return crypto.createHash('sha256').update(plain).digest('hex');
}

interface DashboardSettingsRow {
  id: string;
  password_hash: string;
  updated_at: string;
}

export async function POST(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json(
      { ok: false, error: 'Database not configured' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { password?: string };
    const password = (body.password ?? '').trim();
    if (!password) {
      return NextResponse.json(
        { ok: false, error: 'Please enter the dashboard password.' },
        { status: 400 }
      );
    }

    const res = await supabaseFetch<DashboardSettingsRow[]>(
      'dashboard_settings?select=*&id=eq.default&limit=1'
    );

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: 'Dashboard settings table not found. Run migration v2.' },
        { status: 500 }
      );
    }

    const row = res.data?.[0];
    const incomingHash = hashPassword(password);

    if (!row) {
      // Fallback if row wasn't seeded
      return NextResponse.json(
        { ok: false, error: 'Dashboard password not initialized.' },
        { status: 404 }
      );
    }

    if (row.password_hash !== incomingHash) {
      return NextResponse.json(
        { ok: false, error: 'Incorrect dashboard password.' },
        { status: 401 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST /api/dashboard/auth failed:', err);
    return NextResponse.json(
      { ok: false, error: 'Verification failed.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json(
      { ok: false, error: 'Database not configured' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
    const currentPassword = (body.currentPassword ?? '').trim();
    const newPassword = (body.newPassword ?? '').trim();

    if (!currentPassword || newPassword.length < 4) {
      return NextResponse.json(
        { ok: false, error: 'New password must be at least 4 characters.' },
        { status: 400 }
      );
    }

    const res = await supabaseFetch<DashboardSettingsRow[]>(
      'dashboard_settings?select=*&id=eq.default&limit=1'
    );
    const row = res.data?.[0];
    if (!row || row.password_hash !== hashPassword(currentPassword)) {
      return NextResponse.json(
        { ok: false, error: 'Current dashboard password is incorrect.' },
        { status: 401 }
      );
    }

    const updateRes = await supabaseFetch('dashboard_settings?id=eq.default', {
      method: 'PATCH',
      body: JSON.stringify({
        password_hash: hashPassword(newPassword),
        updated_at: new Date().toISOString(),
      }),
    });

    if (!updateRes.ok) {
      return NextResponse.json(
        { ok: false, error: updateRes.error ?? 'Failed to update password.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/dashboard/auth failed:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to update dashboard password.' },
      { status: 500 }
    );
  }
}
