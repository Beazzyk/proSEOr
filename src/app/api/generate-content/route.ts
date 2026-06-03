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

    // Narrow runtime guard: catch malformed JSONB before building the Claude prompt
    if (!row.result || typeof row.result !== 'object' || !('extractedElements' in row.result)) {
      console.error('[api/generate-content] Stored result failed structural validation for analysis:', analysisId);
      return NextResponse.json(
        { error: 'Analysis data is corrupted. Please re-run the analysis.', code: 'CORRUPT_RESULT' },
        { status: 422 },
      );
    }

    const existingResult = row.result as FullAnalysisResult;

    // Quota check: free-tier users are capped at the same monthly limit as analyses.
    // Content generation is a paid Claude call — must enforce before invoking the AI.
    //
    // TOCTOU NOTE (WR-01): This is a read-then-check pattern. Two concurrent requests
    // that both read count=9 against a limit of 10 will both pass and both invoke Claude.
    // The correct fix is a DB-side atomic increment-and-check using an RPC such as:
    //   supabase.rpc('increment_usage_and_check', { p_user_id, p_month, p_limit })
    // Until that RPC is created, this guard provides best-effort protection only.
    // The off-by-one risk is bounded (at most 1 extra call per concurrent burst).
    const currentMonth = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('tier, status')
      .eq('user_id', user.id)
      .maybeSingle();

    const isFreeTier = !sub || sub.tier === 'free';
    if (isFreeTier) {
      const { data: usage } = await supabase
        .from('usage_tracking')
        .select('analysis_count')
        .eq('user_id', user.id)
        .eq('month', currentMonth)
        .maybeSingle();

      const count = usage?.analysis_count ?? 0;
      const FREE_TIER_MONTHLY_LIMIT = 10;
      if (count >= FREE_TIER_MONTHLY_LIMIT) {
        return NextResponse.json(
          { error: 'Content generation limit reached. Upgrade your plan.', code: 'QUOTA_EXCEEDED' },
          { status: 402 },
        );
      }
    }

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
