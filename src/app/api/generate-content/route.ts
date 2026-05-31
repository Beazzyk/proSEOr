import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';
import { callClaudeForContent } from '@/modules/content-generator/index';
import { AiOutputError } from '@/modules/ai/types';
import type { FullAnalysisResult } from '@/modules/analysis/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const RequestSchema = z.object({
  analysisId: z.string().uuid('analysisId must be a valid UUID.'),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json(
        { error: 'You must be logged in.', code: 'UNAUTHORIZED' },
        { status: 401 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON body.', code: 'INVALID_JSON' },
        { status: 400 },
      );
    }

    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid request.', code: 'INVALID_INPUT' },
        { status: 400 },
      );
    }

    const { analysisId } = parsed.data;
    const supabase = await createClient();

    // Ownership check: fetch row by id AND user_id — returns null on mismatch (IDOR prevention)
    const { data: row, error: fetchError } = await supabase
      .from('analyses')
      .select('result')
      .eq('id', analysisId)
      .eq('user_id', user.id)
      .single();

    if (fetchError || !row) {
      // Return 404, not 403 — avoids exposing whether the ID exists (T-08-01 mitigation)
      return NextResponse.json(
        { error: 'Analysis not found.', code: 'NOT_FOUND' },
        { status: 404 },
      );
    }

    const existingResult = row.result as FullAnalysisResult;

    // Generate content via Claude
    const generatedContent = await callClaudeForContent(existingResult);

    // Patch JSONB: spread existing result, add generatedContent key
    // CRITICAL: always spread existingResult first — direct .update({ result: { generatedContent } })
    // would overwrite the entire JSONB column and drop score/issues/recommendations (T-08-06 mitigation)
    const { error: updateError } = await supabase
      .from('analyses')
      .update({ result: { ...existingResult, generatedContent } })
      .eq('id', analysisId)
      .eq('user_id', user.id);

    if (updateError) {
      console.error('[api/generate-content] JSONB update failed:', updateError.message);
      return NextResponse.json(
        { error: 'Failed to persist generated content.', code: 'PERSIST_ERROR' },
        { status: 500 },
      );
    }

    return NextResponse.json({ generatedContent }, { status: 200 });
  } catch (err) {
    if (err instanceof AiOutputError) {
      return NextResponse.json(
        { error: 'Content generation failed. Please try again.', code: err.code },
        { status: 502 },
      );
    }
    console.error('[api/generate-content] Unexpected error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred.', code: 'INTERNAL_ERROR' },
      { status: 500 },
    );
  }
}
