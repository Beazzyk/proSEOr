import { NextResponse } from 'next/server';
import { getSession } from '@/modules/auth/index';
import { getValidAccessToken, revokeToken, deleteTokens } from '@/modules/google/index';

export const runtime = 'nodejs';

export async function DELETE(): Promise<NextResponse> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const accessToken = await getValidAccessToken(user.id);
  if (accessToken) {
    await revokeToken(accessToken).catch(() => null);
  }
  await deleteTokens(user.id);

  return NextResponse.json({ ok: true });
}
