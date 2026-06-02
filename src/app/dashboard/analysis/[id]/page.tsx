import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, RefreshCw, Globe, Calendar, Sparkles, AlertCircle, Code2, Puzzle } from 'lucide-react';
import { requireAuth } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';
import type { FullAnalysisResult } from '@/modules/analysis/types';
import { ScoreBadge } from '@/components/score-badge';
import { IssuesList } from '@/components/issues-list';
import { RewriteCard } from '@/components/rewrite-card';
import { CopyPromptButton } from '@/components/copy-prompt-button';
import { CopyWpGuideButton } from '@/components/copy-wp-guide-button';
import { GoogleDataPanel } from '@/components/google-data-panel';
import { KeywordProposals } from '@/components/keyword-proposals';
import { WhyCompetitorsPanel } from '@/components/why-competitors-panel';
import { ContentGapPanel } from '@/components/content-gap-panel';
import { ContentGeneratorPanel } from '@/components/content-generator-panel';
import { ActionPlanPanel } from '@/components/action-plan-panel';
import type { GoogleAnalyticsData } from '@/modules/google/types';
import type { ContentGeneratorOutput } from '@/modules/content-generator/types';
import type { ActionPlan } from '@/modules/action-plan/types';

interface PageProps {
  params: Promise<{ id: string }>;
}

function IssueSummaryGrid({ issues }: { issues: FullAnalysisResult['issues'] }) {
  const critical = issues.filter((i) => i.severity === 'Critical').length;
  const warnings = issues.filter((i) => i.severity === 'Warning').length;
  const info = issues.filter((i) => i.severity === 'Info').length;

  const cells = [
    { count: critical, label: 'Critical', color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/15' },
    { count: warnings, label: 'Warnings', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/15' },
    { count: info,     label: 'Info',     color: 'text-sky-400',  bg: 'bg-sky-500/10 border-sky-500/15'  },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {cells.map(({ count, label, color, bg }) => (
        <div key={label} className={`rounded-lg border ${bg} p-3 text-center`}>
          <div className={`text-[22px] font-bold tabular-nums font-mono ${color}`}>{count}</div>
          <div className="text-[10.5px] text-zinc-500 mt-0.5">{label}</div>
        </div>
      ))}
    </div>
  );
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

  const hostname = (() => {
    try { return new URL(row.url as string).hostname; } catch { return row.url as string; }
  })();

  const dateStr = new Date(row.created_at as string).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <div className="border-b border-white/[0.06] bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto max-w-[1200px] px-4 md:px-6 h-14 flex items-center gap-3">
          <Link
            href="/dashboard/history"
            className="inline-flex items-center gap-1.5 text-[12.5px] text-zinc-500 hover:text-zinc-200 transition shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">History</span>
          </Link>
          <div className="h-4 w-px bg-white/[0.08] hidden sm:block" />
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Globe className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
            <span className="text-[13px] text-zinc-300 font-mono truncate">{hostname}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-[11.5px] text-zinc-600 shrink-0">
            <Calendar className="h-3 w-3" />
            {dateStr}
          </div>
          <CopyWpGuideButton result={result} url={row.url as string} />
          <CopyPromptButton result={result} url={row.url as string} />
          <Link
            href={`/dashboard/analysis?url=${encodeURIComponent(row.url as string)}`}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-[12px] text-zinc-300 transition shrink-0"
          >
            <RefreshCw className="h-3 w-3" />
            <span className="hidden sm:inline">Re-analyze</span>
          </Link>
        </div>
      </div>

      {/* WordPress detection banner */}
      {extractedElements.isWordPress && (
        <div className="border-b border-purple-500/20 bg-purple-500/[0.04]">
          <div className="mx-auto max-w-[1200px] px-4 md:px-6 py-3 flex items-center gap-3">
            <Puzzle className="h-4 w-4 text-purple-400 shrink-0" />
            <p className="text-[12.5px] text-purple-300/80">
              <span className="font-semibold">WordPress detected.</span>{' '}
              {extractedElements.wordPressSeoPlugin && extractedElements.wordPressSeoPlugin !== 'none'
                ? <>SEO plugin: <span className="font-semibold text-purple-200">{
                    extractedElements.wordPressSeoPlugin === 'yoast' ? 'Yoast SEO' :
                    extractedElements.wordPressSeoPlugin === 'rank-math' ? 'Rank Math' :
                    extractedElements.wordPressSeoPlugin === 'aioseo' ? 'All in One SEO' :
                    'SEOPress'
                  }</span>. All fix instructions are tailored to your plugin.</>
                : <span className="text-amber-300/80 font-medium">No SEO plugin found — install Yoast SEO or Rank Math to fix most issues automatically.</span>
              }
            </p>
          </div>
        </div>
      )}

      {/* JS-rendered info banner */}
      {result.isJsRendered && (
        <div className="border-b border-brand-500/20 bg-brand-500/[0.04]">
          <div className="mx-auto max-w-[1200px] px-4 md:px-6 py-3 flex items-start gap-3">
            <Code2 className="h-4 w-4 text-brand-400 shrink-0 mt-0.5" />
            <p className="text-[12.5px] text-brand-300/80 leading-relaxed">
              <span className="font-semibold">JavaScript-rendered page.</span>{' '}
              Analysis was performed on the fully rendered version (React/Next.js/Vue content included).
              Score reflects what Google sees after executing JavaScript.
            </p>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="mx-auto max-w-[1200px] px-4 md:px-6 pt-6 md:pt-8">
        <div className="grid grid-cols-12 gap-6">

          {/* Left rail — sticky */}
          <div className="col-span-12 lg:col-span-4">
            <div className="lg:sticky lg:top-[57px] flex flex-col gap-4">
              {/* Score card */}
              <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 backdrop-blur-sm p-6">
                <ScoreBadge
                  score={result.score}
                  categoryScores={result.categoryScores}
                  previousScore={previousScore}
                />
              </div>

              {/* Issue summary card */}
              <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 backdrop-blur-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="h-3.5 w-3.5 text-zinc-500" />
                  <div className="text-[12px] uppercase tracking-[0.14em] text-zinc-500 font-medium">Issues found</div>
                  <div className="font-mono text-[11px] text-zinc-600 ml-auto">({result.issues.length})</div>
                </div>
                <IssueSummaryGrid issues={result.issues} />
              </div>

              {/* Keyword chip */}
              {(result.inferredKeyword || result.relatedKeywords?.length > 0) && (
                <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 backdrop-blur-sm px-5 py-4">
                  <div className="text-[10.5px] uppercase tracking-[0.14em] text-zinc-500 mb-1.5">Target keywords</div>
                  {result.inferredKeyword && (
                    <div className="font-mono text-[13px] text-brand-300 mb-2">{result.inferredKeyword}</div>
                  )}
                  {result.relatedKeywords?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {result.relatedKeywords.map((kw) => (
                        <span key={kw} className="font-mono text-[11px] text-zinc-400 bg-white/[0.04] border border-white/[0.06] rounded px-1.5 py-0.5">
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Image stats card */}
              {(() => {
                const imgs = result.extractedElements.images;
                if (!imgs) return null;
                const withAlt = imgs.total - imgs.missingAlt - imgs.emptyAlt;
                const allGood = imgs.total > 0 && imgs.missingAlt === 0 && (imgs.withoutDimensions ?? 0) === 0;
                return (
                  <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 backdrop-blur-sm px-5 py-4">
                    <div className="text-[10.5px] uppercase tracking-[0.14em] text-zinc-500 mb-3">Images</div>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="text-zinc-400">Total found</span>
                        <span className="font-mono text-zinc-200">{imgs.total}</span>
                      </div>
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="text-zinc-400">With alt text</span>
                        <span className={`font-mono ${allGood ? 'text-brand-300' : 'text-zinc-200'}`}>{withAlt}</span>
                      </div>
                      {imgs.missingAlt > 0 && (
                        <div className="flex items-center justify-between text-[12.5px]">
                          <span className="text-zinc-400">Missing alt</span>
                          <span className="font-mono text-rose-400">{imgs.missingAlt}</span>
                        </div>
                      )}
                      {imgs.emptyAlt > 0 && (
                        <div className="flex items-center justify-between text-[12.5px]">
                          <span className="text-zinc-400">Empty alt=&quot;&quot;</span>
                          <span className="font-mono text-amber-400">{imgs.emptyAlt}</span>
                        </div>
                      )}
                      {(imgs.withoutDimensions ?? 0) > 0 && (
                        <div className="flex items-center justify-between text-[12.5px]">
                          <span className="text-zinc-400">No width/height</span>
                          <span className="font-mono text-amber-400">{imgs.withoutDimensions}</span>
                        </div>
                      )}
                      {(imgs.withGenericFilenames ?? 0) > 0 && (
                        <div className="flex items-center justify-between text-[12.5px]">
                          <span className="text-zinc-400">Generic filenames</span>
                          <span className="font-mono text-sky-400">{imgs.withGenericFilenames}</span>
                        </div>
                      )}
                      {imgs.total === 0 && (
                        <div className="text-[11.5px] text-zinc-600">No images detected on this page.</div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Right column */}
          <div className="col-span-12 lg:col-span-8 flex flex-col gap-8">

            {/* Action Plan — must be FIRST element in right column (ACT-01: above score and all other sections) */}
            {result.actionPlan && (
              <ActionPlanPanel actions={(result.actionPlan as ActionPlan).actions} />
            )}

            {/* Claude's take */}
            {result.aiStatus === 'failed' ? (
              <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.04] p-5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-6 w-6 rounded-md bg-rose-500/15 border border-rose-500/25 inline-flex items-center justify-center">
                    <AlertCircle className="h-3 w-3 text-rose-400" />
                  </div>
                  <div className="text-[12px] font-semibold text-rose-400 uppercase tracking-[0.12em]">Claude&apos;s take</div>
                </div>
                <p className="text-[13.5px] text-zinc-400 leading-relaxed">AI analysis failed. SEO score and issues are still available.</p>
                {result.aiError && (
                  <p className="mt-2 text-[11.5px] font-mono text-rose-400/80 bg-rose-500/5 border border-rose-500/15 rounded px-3 py-2 break-all">
                    {result.aiError}
                  </p>
                )}
              </div>
            ) : recommendations.overallSummary ? (
              <div className="rounded-xl border border-brand-500/25 bg-gradient-to-br from-brand-500/[0.05] to-transparent p-6">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-6 w-6 rounded-md bg-brand-500/15 border border-brand-500/25 inline-flex items-center justify-center">
                    <Sparkles className="h-3 w-3 text-brand-300" />
                  </div>
                  <div className="text-[12px] font-semibold text-brand-300 uppercase tracking-[0.12em]">Claude&apos;s take</div>
                </div>
                <p className="text-[14px] text-zinc-300 leading-relaxed">{recommendations.overallSummary}</p>
              </div>
            ) : null}

            {/* Google Data — before rewrites so user sees data context first */}
            {result.googleData && (result.googleData.gsc ?? result.googleData.ga4) && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="text-[13px] font-semibold text-zinc-100">Search &amp; Traffic Data</div>
                  <div className="flex-1 h-px bg-white/[0.05]" />
                </div>
                <GoogleDataPanel data={result.googleData as GoogleAnalyticsData} />
              </div>
            )}

            {/* AI Rewrites */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <div className="text-[13px] font-semibold text-zinc-100">AI-Optimized Rewrites</div>
                <div className="flex-1 h-px bg-white/[0.05]" />
              </div>
              <div className="flex flex-col gap-6">
                <RewriteCard
                  label="Title Tag"
                  original={extractedElements.title}
                  rewrite={recommendations.titleRewrite.text}
                  reasoning={recommendations.titleRewrite.reasoning}
                  index={0}
                />
                <RewriteCard
                  label="Meta Description"
                  original={extractedElements.metaDescription}
                  rewrite={recommendations.metaDescriptionRewrite.text}
                  reasoning={recommendations.metaDescriptionRewrite.reasoning}
                  index={1}
                />
                <RewriteCard
                  label="H1 Heading"
                  original={extractedElements.h1}
                  rewrite={recommendations.h1Rewrite.text}
                  reasoning={recommendations.h1Rewrite.reasoning}
                  index={2}
                />
              </div>
            </div>

            {/* Keyword Proposals */}
            {recommendations.keywordProposals && recommendations.keywordProposals.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="text-[13px] font-semibold text-zinc-100">Keyword Opportunities</div>
                  <div className="flex-1 h-px bg-white/[0.05]" />
                </div>
                <KeywordProposals proposals={recommendations.keywordProposals} />
              </div>
            )}

            {/* Why Competitors Outrank You */}
            {result.competitorData && result.competitorData.competitors.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="text-[13px] font-semibold text-zinc-100">Why Competitors Outrank You</div>
                  <div className="flex-1 h-px bg-white/[0.05]" />
                </div>
                <WhyCompetitorsPanel
                  competitorData={result.competitorData}
                  competitorComparison={result.competitorComparison}
                  comparisonInsight={result.comparisonInsight}
                />
              </div>
            )}

            {/* Content Gap Analysis */}
            {result.contentGapAnalysis && result.contentGapAnalysis.topics.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="text-[13px] font-semibold text-zinc-100">Content Gap Analysis</div>
                  <div className="flex-1 h-px bg-white/[0.05]" />
                </div>
                <ContentGapPanel contentGapAnalysis={result.contentGapAnalysis} />
              </div>
            )}

            {/* Content Generator */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="text-[13px] font-semibold text-zinc-100">Content Generator</div>
                <div className="flex-1 h-px bg-white/[0.05]" />
              </div>
              <ContentGeneratorPanel
                analysisId={id}
                initialGeneratedContent={result.generatedContent as ContentGeneratorOutput | undefined}
              />
            </div>

            {/* Issues */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <div className="text-[13px] font-semibold text-zinc-100">All Issues</div>
                <div className="flex-1 h-px bg-white/[0.05]" />
              </div>
              <IssuesList issues={result.issues} />
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
