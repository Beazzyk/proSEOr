'use client';

import { Globe2 } from 'lucide-react';
import type { CompetitorData, CompetitorSnapshot } from '@/modules/competitor/types';

interface Props {
  data?: CompetitorData;
}

function truncateUrl(url: string, max: number): string {
  try {
    const u = new URL(url);
    const display = u.hostname + u.pathname;
    return display.length > max ? display.slice(0, max) + '…' : display;
  } catch {
    return url.length > max ? url.slice(0, max) + '…' : url;
  }
}

function Field({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <div className="text-[10.5px] uppercase tracking-[0.13em] text-zinc-500 mb-0.5">{label}</div>
      <div className="text-[13px] text-zinc-300 leading-snug">{value}</div>
    </div>
  );
}

function RelevanceBadge({ score }: { score: number | undefined }) {
  if (score == null) return null;
  const colorClass =
    score >= 70
      ? 'bg-emerald-500/15 border-emerald-500/20 text-emerald-300'
      : score >= 40
        ? 'bg-amber-500/15 border-amber-500/20 text-amber-300'
        : 'bg-red-500/15 border-red-500/20 text-red-300';
  return (
    <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-medium border ${colorClass}`}>
      {score}% match
    </span>
  );
}

function CompetitorCard({ competitor, index }: { competitor: CompetitorSnapshot; index: number }) {
  const metaDisplay =
    competitor.metaDescription.length > 120
      ? competitor.metaDescription.slice(0, 120) + '…'
      : competitor.metaDescription;

  return (
    <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
      {/* Card header */}
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
        <div className="h-5 w-5 rounded bg-violet-500/15 border border-violet-500/20 inline-flex items-center justify-center shrink-0">
          <Globe2 className="h-3 w-3 text-violet-300" />
        </div>
        <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">
          Competitor {index + 1}
        </div>
        <RelevanceBadge score={competitor.relevanceScore} />
        <a
          href={competitor.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto text-[11px] text-zinc-500 hover:text-zinc-300 font-mono truncate max-w-[260px] transition"
          title={competitor.url}
        >
          {truncateUrl(competitor.url, 60)}
        </a>
      </div>

      {/* Card body */}
      <div className="p-5 flex flex-col gap-3">
        <Field label="Title" value={competitor.title} />
        <Field label="H1" value={competitor.h1} />

        {/* H2s as chips */}
        {competitor.h2s.slice(0, 4).length > 0 && (
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.13em] text-zinc-500 mb-1.5">H2s</div>
            <div className="flex flex-wrap gap-1.5">
              {competitor.h2s.slice(0, 4).map((h2, i) => (
                <span
                  key={i}
                  className="inline-flex items-center px-2 py-0.5 rounded border border-white/[0.08] bg-white/[0.03] text-[11.5px] text-zinc-400 font-mono"
                >
                  {h2.length > 50 ? h2.slice(0, 50) + '…' : h2}
                </span>
              ))}
            </div>
          </div>
        )}

        <Field label="Meta" value={metaDisplay} />
      </div>
    </div>
  );
}

export function CompetitorPanel({ data }: Props) {
  if (!data || data.competitors.length === 0) {
    return null;
  }

  // Competitor data present — render query line + competitor cards
  return (
    <div className="flex flex-col gap-4">
      <div className="text-[11px] text-zinc-500">
        SERP query: <span className="font-mono text-zinc-400">{data.query}</span>
      </div>
      {data.competitors.map((competitor, index) => (
        <CompetitorCard key={competitor.url} competitor={competitor} index={index} />
      ))}
    </div>
  );
}
