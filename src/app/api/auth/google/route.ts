import { NextResponse } from 'next/server';
import { getSession } from '@/modules/auth/index';
import { buildAuthUrl } from '@/modules/google/index';
import { cookies } from 'next/headers';
import crypto from 'crypto';

export const runtime = 'nodejs';

export async function GET(): Promise<NextResponse> {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const state = crypto.randomBytes(16).toString('hex');
  const cookieStore = await cookies();
  cookieStore.set('google_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600,
    path: '/',
  });

  return NextResponse.redirect(buildAuthUrl(state));
}
