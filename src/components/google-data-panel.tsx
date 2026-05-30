'use client';

import { TrendingUp, MousePointerClick, Eye, BarChart2, Clock, Users, Globe2 } from 'lucide-react';
import type { GoogleAnalyticsData, GscQueryRow } from '@/modules/google/types';
import { cn } from '@/lib/utils';

interface Props {
  data: GoogleAnalyticsData;
}

function Stat({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="text-[10.5px] uppercase tracking-[0.13em] text-zinc-500">{label}</div>
      <div className={cn('text-[22px] font-bold font-mono tabular-nums', color ?? 'text-zinc-100')}>{value}</div>
      {sub && <div className="text-[11px] text-zinc-600">{sub}</div>}
    </div>
  );
}

function positionColor(pos: number) {
  if (pos <= 3) return 'text-brand-300';
  if (pos <= 10) return 'text-amber-300';
  return 'text-zinc-400';
}

const OPPORTUNITY_CONFIG = {
  quick_win: { label: 'Quick win', bg: 'bg-brand-500/15 text-brand-300 border-brand-500/25' },
  striking_distance: { label: 'Striking distance', bg: 'bg-amber-500/15 text-amber-300 border-amber-500/25' },
  low_ctr: { label: 'Low CTR', bg: 'bg-rose-500/15 text-rose-300 border-rose-500/25' },
} as const;

function OpportunityBadge({ type }: { type: GscQueryRow['opportunity'] }) {
  if (!type) return null;
  const { label, bg } = OPPORTUNITY_CONFIG[type];
  return (
    <span className={cn('inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium shrink-0', bg)}>
      {label}
    </span>
  );
}

function QueryRow({ row, showOpportunity = true }: { row: GscQueryRow; showOpportunity?: boolean }) {
  return (
    <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-2 items-center px-3 py-2 rounded-lg bg-white/[0.02] hover:bg-white/[0.04] transition">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[13px] text-zinc-200 font-mono truncate">{row.query}</span>
        {showOpportunity && <OpportunityBadge type={row.opportunity} />}
      </div>
      <div className={cn('text-[12px] font-mono font-semibold shrink-0', positionColor(row.position))}>
        #{row.position}
      </div>
      <div className="flex items-center gap-1 text-[11.5px] text-zinc-500 shrink-0 w-12 justify-end">
        <MousePointerClick className="h-3 w-3 shrink-0" />
        {row.clicks}
      </div>
      <div className="flex items-center gap-1 text-[11.5px] text-zinc-600 shrink-0 w-14 justify-end">
        <Eye className="h-3 w-3 shrink-0" />
        {row.impressions}
      </div>
      <div className="text-[11px] text-zinc-600 shrink-0 w-12 text-right font-mono">
        {row.ctr}%
      </div>
    </div>
  );
}

function QuerySection({ title, rows, showOpportunity = true }: { title: string; rows: GscQueryRow[]; showOpportunity?: boolean }) {
  if (rows.length === 0) return null;
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-zinc-500 mb-2">{title}</div>
      <div className="flex flex-col gap-1">
        {rows.map((row) => <QueryRow key={row.query} row={row} showOpportunity={showOpportunity} />)}
      </div>
    </div>
  );
}

export function GoogleDataPanel({ data }: Props) {
  const { gsc, ga4 } = data;
  if (!gsc && !ga4) return null;

  const quickWins = gsc?.topQueries.filter(r => r.opportunity === 'quick_win') ?? [];
  const striking = gsc?.topQueries.filter(r => r.opportunity === 'striking_distance') ?? [];
  const lowCtr = gsc?.topQueries.filter(r => r.opportunity === 'low_ctr') ?? [];
  const rest = gsc?.topQueries.filter(r => !r.opportunity) ?? [];

  return (
    <div className="flex flex-col gap-4">
      {/* GSC Panel */}
      {gsc && (
        <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
            <div className="h-5 w-5 rounded bg-brand-500/15 border border-brand-500/20 inline-flex items-center justify-center shrink-0">
              <TrendingUp className="h-3 w-3 text-brand-300" />
            </div>
            <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">Search Console</div>
            <div className="ml-auto text-[11px] text-zinc-600">{gsc.dateRange}</div>
          </div>

          <div className="p-5 flex flex-col gap-5">
            {/* Summary stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Stat label="Clicks" value={gsc.totalClicks} />
              <Stat label="Impressions" value={gsc.totalImpressions} />
              <Stat
                label="Avg CTR"
                value={`${gsc.avgCtr}%`}
                color={gsc.avgCtr >= 5 ? 'text-brand-300' : gsc.avgCtr >= 2 ? 'text-amber-300' : 'text-rose-300'}
              />
              <Stat label="Avg position" value={`#${gsc.avgPosition}`} color={positionColor(gsc.avgPosition)} />
            </div>

            {/* Legend */}
            {gsc.topQueries.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(OPPORTUNITY_CONFIG).map(([key, { label, bg }]) => (
                  <span key={key} className={cn('inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium', bg)}>
                    {label}
                  </span>
                ))}
                <span className="text-[10px] text-zinc-600 self-center ml-1">— query categories used by AI</span>
              </div>
            )}

            {gsc.topQueries.length > 0 ? (
              <>
                {/* Column headers */}
                <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-2 px-3 text-[10px] uppercase tracking-wider text-zinc-600">
                  <span>Query</span>
                  <span>Position</span>
                  <span className="w-12 text-right">Clicks</span>
                  <span className="w-14 text-right">Impr.</span>
                  <span className="w-12 text-right">CTR</span>
                </div>

                <QuerySection title="🟢 Quick wins — protect these in title & H1" rows={quickWins} />
                <QuerySection title="🟡 Striking distance — add to H2s & body" rows={striking} />
                <QuerySection title="🔴 Low CTR — improve title/meta for these" rows={lowCtr} />
                <QuerySection title="Other queries" rows={rest} showOpportunity={false} />
              </>
            ) : (
              <div className="text-[13px] text-zinc-500 text-center py-4">
                No query data for this URL in the last 28 days
              </div>
            )}

            {/* Site-wide top queries */}
            {gsc.siteWideTopQueries.length > 0 && (
              <div className="border-t border-white/[0.05] pt-5">
                <div className="flex items-center gap-2 mb-3">
                  <Globe2 className="h-3.5 w-3.5 text-zinc-600" />
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Site-wide top queries — context for keyword discovery
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  {gsc.siteWideTopQueries.map((row) => (
                    <QueryRow key={`sw-${row.query}`} row={row} showOpportunity={false} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* GA4 Panel */}
      {ga4 && (
        <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
          <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
            <div className="h-5 w-5 rounded bg-sky-500/15 border border-sky-500/20 inline-flex items-center justify-center shrink-0">
              <BarChart2 className="h-3 w-3 text-sky-300" />
            </div>
            <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">Analytics</div>
            <div className="ml-auto text-[11px] text-zinc-600">{ga4.dateRange}</div>
          </div>

          <div className="p-5 flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Stat label="Sessions" value={ga4.sessions} />
              <Stat
                label="Bounce rate"
                value={`${ga4.bounceRate}%`}
                color={ga4.bounceRate > 70 ? 'text-rose-300' : ga4.bounceRate > 50 ? 'text-amber-300' : 'text-brand-300'}
              />
              <Stat
                label="Avg duration"
                value={`${ga4.avgSessionDuration}s`}
                color={ga4.avgSessionDuration < 30 ? 'text-rose-300' : 'text-zinc-100'}
                sub={ga4.avgSessionDuration >= 60 ? 'good engagement' : ga4.avgSessionDuration < 30 ? 'very short' : undefined}
              />
              <Stat label="New users" value={ga4.newUsers} />
            </div>

            {/* GA4 insights */}
            <div className="flex flex-col gap-1.5">
              {ga4.bounceRate > 70 && (
                <div className="flex items-start gap-2 text-[12px] text-rose-300 bg-rose-500/5 border border-rose-500/15 rounded-lg px-3 py-2">
                  <span className="shrink-0 mt-0.5">⚠</span>
                  <span>High bounce rate — content may not match search intent. Realigning H1 and the opening paragraph with top queries should help.</span>
                </div>
              )}
              {ga4.avgSessionDuration < 30 && (
                <div className="flex items-start gap-2 text-[12px] text-rose-300 bg-rose-500/5 border border-rose-500/15 rounded-lg px-3 py-2">
                  <span className="shrink-0 mt-0.5">⚠</span>
                  <span>Very short average session — users leave quickly. Consider expanding content depth.</span>
                </div>
              )}
              {ga4.bounceRate <= 30 && (
                <div className="flex items-start gap-2 text-[12px] text-brand-300 bg-brand-500/5 border border-brand-500/15 rounded-lg px-3 py-2">
                  <span className="shrink-0 mt-0.5">✓</span>
                  <span>Low bounce rate — content matches intent well. Keyword expansion is safe without restructuring.</span>
                </div>
              )}
              {ga4.avgSessionDuration >= 90 && (
                <div className="flex items-start gap-2 text-[12px] text-brand-300 bg-brand-500/5 border border-brand-500/15 rounded-lg px-3 py-2">
                  <span className="shrink-0 mt-0.5">✓</span>
                  <span>Strong engagement — users spend meaningful time on this page. Good E-E-A-T signal for Google.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
