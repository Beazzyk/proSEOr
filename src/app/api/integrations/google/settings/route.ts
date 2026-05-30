import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const BodySchema = z.object({
  gscSiteUrl: z.string().nullable().optional(),
  ga4PropertyId: z.string().nullable().optional(),
  ga4PropertyName: z.string().nullable().optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const supabase = await createClient();
  await supabase
    .from('user_google_settings')
    .upsert({
      user_id: user.id,
      gsc_site_url: parsed.data.gscSiteUrl ?? null,
      ga4_property_id: parsed.data.ga4PropertyId ?? null,
      ga4_property_name: parsed.data.ga4PropertyName ?? null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

  return NextResponse.json({ ok: true });
}

export async function GET(): Promise<NextResponse> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = await createClient();
  const { data } = await supabase
    .from('user_google_settings')
    .select('gsc_site_url, ga4_property_id, ga4_property_name')
    .eq('user_id', user.id)
    .single();

  return NextResponse.json(data ?? { gsc_site_url: null, ga4_property_id: null, ga4_property_name: null });
}
