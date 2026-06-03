import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/modules/auth/index';
import { runAnalysis, ScraperError } from '@/modules/analysis/index';
import { AiOutputError } from '@/modules/ai/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

const BLOCKED_HOSTNAMES = ['localhost', '0.0.0.0'];

const PRIVATE_IP_RE =
  /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.|169\.254\.|::1$|::ffff:10\.|::ffff:192\.168\.|::ffff:127\.|::ffff:169\.254\.|fd[0-9a-f]{2}:|fc)/i;

const RequestSchema = z.object({
  url: z.string().url('Please provide a valid URL.'),
  targetKeyword: z.string().max(100).optional(),
});

function isSsrfTarget(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname;
    if (BLOCKED_HOSTNAMES.includes(hostname)) return true;
    if (PRIVATE_IP_RE.test(hostname)) return true;
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;
    return false;
  } catch {
    return true;
  }
}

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

    const { url, targetKeyword } = parsed.data;

    if (isSsrfTarget(url)) {
      return NextResponse.json(
        { error: 'This URL is not allowed.', code: 'INVALID_URL' },
        { status: 400 },
      );
    }

    const result = await runAnalysis(url, user.id, targetKeyword);

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof ScraperError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 422 },
      );
    }
    if (err instanceof AiOutputError) {
      return NextResponse.json(
        { error: 'AI analysis failed. Please try again.', code: err.code },
        { status: 502 },
      );
    }
    console.error('[api/analyze] Unexpected error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred.', code: 'INTERNAL_ERROR' },
      { status: 500 },
    );
  }
}
