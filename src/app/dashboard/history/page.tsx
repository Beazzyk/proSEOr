import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BarChart3, TrendingUp, AlertCircle, CalendarDays, Plus } from 'lucide-react';
import { requireAuth } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

interface SearchParams {
  page?: string;
  q?: string;
}

interface PageProps {
  searchParams: Promise<SearchParams>;
}

interface AnalysisRow {
  id: string;
  url: string;
  score: number;
  created_at: string;
  result: { issues?: { severity: string }[] } | null;
}

function MiniScoreRing({ score }: { score: number }) {
  const size = 40;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#f43f5e';

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeDasharray={circumference} strokeDashoffset={offset}
        strokeLinecap="round"
      />
      <text
        x="50%" y="50%"
        dominantBaseline="middle" textAnchor="middle"
        style={{ transform: 'rotate(90deg)', transformOrigin: '50% 50%', fontSize: '10px', fill: color, fontFamily: 'monospace', fontWeight: 600 }}
      >
        {score}
      </text>
    </svg>
  );
}

function scoreColorClass(score: number) {
  if (score >= 80) return 'text-brand-300';
  if (score >= 60) return 'text-amber-300';
  return 'text-rose-300';
}

function EmptyState({ hasFilter }: { hasFilter: boolean }) {
  return (
    <div className="flex flex-col items-center gap-5 py-24 text-center">
      <div className="h-16 w-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 inline-flex items-center justify-center">
        <BarChart3 className="h-7 w-7 text-brand-300" />
      </div>
      <div>
        <div className="text-[16px] font-semibold text-zinc-100 mb-1.5">
          {hasFilter ? 'No results found' : 'No analyses yet'}
        </div>
        <p className="text-[13.5px] text-zinc-500 max-w-[320px]">
          {hasFilter
            ? 'Try a different search term or clear the filter.'
            : 'Analyze your first page to see results here.'}
        </p>
      </div>
      {!hasFilter && (
        <Link
          href="/dashboard/analysis"
          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-brand-500 hover:bg-brand-400 text-zinc-950 text-[13px] font-semibold transition"
        >
          <Plus className="h-3.5 w-3.5" />
          Analyze a page
        </Link>
      )}
    </div>
  );
}

export default async function HistoryPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const q = params.q?.trim() ?? '';
  const offset = (page - 1) * PAGE_SIZE;

  const user = await requireAuth();
  const supabase = await createClient();

  // Stats query — always unfiltered
  const { data: statsRows } = await supabase
    .from('analyses')
    .select('score, created_at, result')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const allRows = (statsRows ?? []) as AnalysisRow[];
  const totalScans = allRows.length;
  const avgScore = totalScans > 0 ? Math.round(allRows.reduce((s, r) => s + r.score, 0) / totalScans) : 0;
  const criticalOpen = allRows.reduce((n, r) => {
    const issues = r.result?.issues ?? [];
    return n + issues.filter((i) => i.severity === 'Critical').length;
  }, 0);
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const thisWeek = allRows.filter((r) => r.created_at >= weekAgo).length;

  // Paginated + filtered list
  let query = supabase
    .from('analyses')
    .select('id, url, score, created_at', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (q) {
    query = query.ilike('url', `%${q}%`);
  }

  const { data: rows, count } = await query.range(offset, offset + PAGE_SIZE - 1);
  const analyses = (rows ?? []) as AnalysisRow[];
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE);

  const stats = [
    { icon: BarChart3,    label: 'Total scans',    value: totalScans,  color: 'text-zinc-100' },
    { icon: TrendingUp,   label: 'Avg. score',     value: avgScore,    color: scoreColorClass(avgScore) },
    { icon: AlertCircle,  label: 'Critical issues', value: criticalOpen, color: criticalOpen > 0 ? 'text-rose-400' : 'text-zinc-100' },
    { icon: CalendarDays, label: 'This week',       value: thisWeek,    color: 'text-zinc-100' },
  ];

  return (
    <div className="min-h-screen pb-16">
      <div className="mx-auto max-w-[900px] px-4 md:px-6 pt-6 md:pt-8">

        {/* Page header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-[22px] font-semibold text-zinc-50 tracking-tight">Analysis History</h1>
            <p className="text-[13px] text-zinc-500 mt-0.5">All pages you&apos;ve run through ProSEOr</p>
          </div>
          <Link
            href="/dashboard/analysis"
            className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-brand-500 hover:bg-brand-400 text-zinc-950 text-[13px] font-semibold transition"
          >
            <Plus className="h-3.5 w-3.5" />
            New analysis
          </Link>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          {stats.map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="rounded-xl border border-white/[0.07] bg-zinc-900/50 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon className="h-3.5 w-3.5 text-zinc-600" />
                <div className="text-[10.5px] uppercase tracking-[0.13em] text-zinc-500">{label}</div>
              </div>
              <div className={cn('text-[26px] font-bold font-mono tabular-nums', color)}>{value}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <form className="mb-5">
          <div className="relative">
            <input
              name="q"
              type="text"
              defaultValue={q}
              placeholder="Filter by URL…"
              className="w-full h-10 rounded-lg bg-zinc-900/60 border border-white/[0.08] text-[13.5px] text-zinc-200 placeholder:text-zinc-600 px-3.5 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500/40 transition font-mono"
            />
          </div>
        </form>

        {/* List */}
        {analyses.length === 0 ? (
          <EmptyState hasFilter={!!q} />
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {analyses.map((row, i) => {
                const hostname = (() => {
                  try { return new URL(row.url).hostname; } catch { return row.url; }
                })();
                const path = (() => {
                  try { const u = new URL(row.url); return u.pathname + u.search; } catch { return ''; }
                })();
                const dateStr = new Date(row.created_at).toLocaleDateString(undefined, {
                  month: 'short', day: 'numeric', year: 'numeric',
                });

                return (
                  <Link
                    key={row.id}
                    href={`/dashboard/analysis/${row.id}`}
                    className="group flex items-center gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/[0.10] transition-all px-4 py-3.5"
                  >
                    {/* Row number */}
                    <div className="font-mono text-[11px] text-zinc-700 w-5 shrink-0 tabular-nums text-right">
                      {offset + i + 1}
                    </div>

                    {/* Mini ring */}
                    <MiniScoreRing score={row.score} />

                    {/* URL */}
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-semibold text-zinc-100 truncate group-hover:text-white transition">{hostname}</div>
                      {path && path !== '/' && (
                        <div className="text-[11.5px] font-mono text-zinc-600 truncate mt-0.5">{path}</div>
                      )}
                    </div>

                    {/* Date */}
                    <div className="hidden sm:block text-[12px] text-zinc-600 shrink-0">{dateStr}</div>

                    {/* Arrow */}
                    <ArrowRight className="h-3.5 w-3.5 text-zinc-700 group-hover:text-zinc-400 transition shrink-0" />
                  </Link>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Link
                    key={p}
                    href={`/dashboard/history?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
                    className={cn(
                      'h-8 min-w-[32px] px-2 rounded-md inline-flex items-center justify-center font-mono text-[12px] transition border',
                      p === page
                        ? 'bg-brand-500/15 text-brand-300 border-brand-500/30'
                        : 'bg-white/[0.02] text-zinc-500 border-white/[0.06] hover:bg-white/[0.06] hover:text-zinc-200',
                    )}
                  >
                    {p}
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
