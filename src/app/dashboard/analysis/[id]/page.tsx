import { notFound } from 'next/navigation';
import { requireAuth } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';
import type { FullAnalysisResult } from '@/modules/analysis/types';
import { ScoreBadge } from '@/components/score-badge';
import { IssuesList } from '@/components/issues-list';
import { RewriteCard } from '@/components/rewrite-card';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AnalysisResultPage({ params }: PageProps) {
  const { id } = await params;
  const user = await requireAuth();
  const supabase = await createClient();

  const { data: row } = await supabase
    .from('analyses')
    .select('id, url, score, result, created_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (!row) notFound();

  const result = row.result as FullAnalysisResult;

  const { data: prev } = await supabase
    .from('analyses')
    .select('score')
    .eq('user_id', user.id)
    .eq('url', row.url as string)
    .neq('id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const previousScore = prev ? (prev.score as number) : undefined;
  const { extractedElements, recommendations } = result;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="truncate text-2xl font-bold tracking-tight">{row.url as string}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Analyzed {new Date(row.created_at as string).toLocaleDateString()}
        </p>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold">SEO Score</h2>
        <ScoreBadge
          score={result.score}
          categoryScores={result.categoryScores}
          previousScore={previousScore}
        />
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">
          Issues ({result.issues.length})
        </h2>
        <IssuesList issues={result.issues} />
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">AI-Optimized Rewrites</h2>
        <div className="grid gap-4">
          <RewriteCard
            label="Title Tag"
            original={extractedElements.title}
            rewrite={recommendations.titleRewrite.text}
            reasoning={recommendations.titleRewrite.reasoning}
          />
          <RewriteCard
            label="Meta Description"
            original={extractedElements.metaDescription}
            rewrite={recommendations.metaDescriptionRewrite.text}
            reasoning={recommendations.metaDescriptionRewrite.reasoning}
          />
          <RewriteCard
            label="H1 Heading"
            original={extractedElements.h1}
            rewrite={recommendations.h1Rewrite.text}
            reasoning={recommendations.h1Rewrite.reasoning}
          />
        </div>
      </section>
    </div>
  );
}
