import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/modules/auth/index';
import { exchangeCode, saveTokens } from '@/modules/google/index';
import { cookies } from 'next/headers';

export const runtime = 'nodejs';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const { searchParams } = new URL(request.url);

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');
  const savedState = cookieStore.get('google_oauth_state')?.value;

  cookieStore.delete('google_oauth_state');

  if (error) {
    return NextResponse.redirect(new URL('/dashboard/settings?error=google_denied', request.url));
  }

  if (!code || !state || state !== savedState) {
    return NextResponse.redirect(new URL('/dashboard/settings?error=invalid_state', request.url));
  }

  const user = await getSession();
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  let tokens;
  try {
    tokens = await exchangeCode(code);
  } catch (err) {
    console.error('[google/callback] token exchange failed:', err);
    return NextResponse.redirect(new URL('/dashboard/settings?error=token_exchange', request.url));
  }

  try {
    await saveTokens(user.id, tokens);
  } catch (err) {
    console.error('[google/callback] token storage failed:', err);
    return NextResponse.redirect(new URL('/dashboard/settings?error=token_storage', request.url));
  }

  return NextResponse.redirect(new URL('/dashboard/settings?connected=1', request.url));
}
