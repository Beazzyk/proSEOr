import { NextResponse } from 'next/server';
import { getSession } from '@/modules/auth/index';
import { getValidAccessToken, listGscSites, listGa4Properties } from '@/modules/google/index';

export const runtime = 'nodejs';

export async function GET(): Promise<NextResponse> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const accessToken = await getValidAccessToken(user.id);
  if (!accessToken) return NextResponse.json({ error: 'Not connected' }, { status: 403 });

  const [gscSites, ga4Properties] = await Promise.all([
    listGscSites(accessToken).catch(() => []),
    listGa4Properties(accessToken).catch(() => []),
  ]);

  return NextResponse.json({ gscSites, ga4Properties });
}
