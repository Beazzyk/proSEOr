import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const BodySchema = z.object({
  dataforseoLogin: z.string().nullable().optional(),
  dataforseoKey: z.string().nullable().optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const supabase = await createClient();
  await supabase
    .from('user_serp_settings')
    .upsert({
      user_id: user.id,
      dataforseo_login: parsed.data.dataforseoLogin ?? null,
      dataforseo_key: parsed.data.dataforseoKey ?? null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

  return NextResponse.json({ ok: true });
}

export async function GET(): Promise<NextResponse> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabase = await createClient();
  const { data } = await supabase
    .from('user_serp_settings')
    .select('dataforseo_login, dataforseo_key')
    .eq('user_id', user.id)
    .single();

  return NextResponse.json(data ?? { dataforseo_login: null, dataforseo_key: null });
}
