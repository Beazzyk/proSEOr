import { BarChart2 } from 'lucide-react';
import type { CompetitorData } from '@/modules/competitor/types';
import type { ComparisonInsight, CompetitorComparison, MetricRow } from '@/modules/comparison-insight/types';

interface Props {
  competitorData: CompetitorData;
  competitorComparison?: CompetitorComparison;
  comparisonInsight?: ComparisonInsight;
}

function StatusBadge({ userWins }: { userWins: boolean | null }) {
  if (userWins === null) {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border bg-zinc-500/10 border-zinc-500/20 text-zinc-500">
        —
      </span>
    );
  }
  if (userWins) {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border bg-emerald-500/15 border-emerald-500/20 text-emerald-300">
        OK
      </span>
    );
  }
  return (
    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border bg-rose-500/15 border-rose-500/20 text-rose-300">
      Gap
    </span>
  );
}

function formatValue(value: string | number | boolean | null, unit?: string): string {
  if (value === null) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const suffix = unit ? ` ${unit}` : '';
  return `${value}${suffix}`;
}

function MetricTableRow({ row }: { row: MetricRow }) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-white/[0.04] last:border-0">
      <div className="w-[130px] shrink-0 text-[11.5px] text-zinc-400">{row.metric}</div>
      <div className="flex-1 font-mono text-[12px] text-zinc-200 tabular-nums">
        {formatValue(row.userValue, row.unit)}
      </div>
      <div className="flex-1 font-mono text-[12px] text-zinc-400 tabular-nums">
        {formatValue(row.avgCompetitor, row.unit)}
      </div>
      <StatusBadge userWins={row.userWins} />
    </div>
  );
}

export function WhyCompetitorsPanel({ competitorData, competitorComparison, comparisonInsight }: Props) {
  if (!competitorData || competitorData.competitors.length === 0) return null;

  // Determine if we have any meaningful metric data to display
  const hasAnyMetric = competitorComparison?.rows.some((r) => r.avgCompetitor !== null) ?? false;

  return (
    <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
        <div className="h-5 w-5 rounded bg-violet-500/15 border border-violet-500/20 inline-flex items-center justify-center shrink-0">
          <BarChart2 className="h-3 w-3 text-violet-300" />
        </div>
        <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">
          Why Competitors Outrank You
        </div>
        <div className="ml-auto text-[11px] text-zinc-500 font-mono">
          {competitorData.competitors.length} competitor{competitorData.competitors.length !== 1 ? 's' : ''} analyzed
        </div>
      </div>

      {/* Metrics comparison table */}
      {competitorComparison && (
        <div className="px-5 pt-4 pb-2">
          {/* Table column headers */}
          <div className="flex items-center gap-3 pb-2 border-b border-white/[0.05]">
            <div className="w-[130px] shrink-0 text-[10px] uppercase tracking-[0.13em] text-zinc-600">Metric</div>
            <div className="flex-1 text-[10px] uppercase tracking-[0.13em] text-zinc-600">Your Page</div>
            <div className="flex-1 text-[10px] uppercase tracking-[0.13em] text-zinc-600">Avg Competitor</div>
            <div className="text-[10px] uppercase tracking-[0.13em] text-zinc-600 w-10 text-right">Status</div>
          </div>

          {/* Rows or fallback */}
          {hasAnyMetric ? (
            <div className="mt-1">
              {competitorComparison.rows.map((row) => (
                <MetricTableRow key={row.metric} row={row} />
              ))}
            </div>
          ) : (
            <p className="text-[12.5px] text-zinc-500 py-4">
              Competitor metrics not available for this analysis.
            </p>
          )}
        </div>
      )}

      {/* AI insight paragraph */}
      {comparisonInsight?.paragraph && (
        <div className="px-5 py-4 border-t border-white/[0.05]">
          <div className="text-[10px] uppercase tracking-[0.13em] text-zinc-500 mb-2">AI Insight</div>
          <p className="text-[13.5px] text-zinc-300 leading-relaxed">
            {comparisonInsight.paragraph}
          </p>
        </div>
      )}

      {/* Show fallback when neither table nor paragraph is available */}
      {!competitorComparison && !comparisonInsight && (
        <div className="px-5 py-4">
          <p className="text-[12.5px] text-zinc-500">
            Competitor comparison data not available for this analysis.
          </p>
        </div>
      )}
    </div>
  );
}
