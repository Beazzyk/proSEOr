'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { ScoreRing } from '@/components/score-ring';
import { cn } from '@/lib/utils';
import type { CategoryScores } from '@/modules/analyzer/types';

interface ScoreBadgeProps {
  score: number;
  categoryScores: CategoryScores;
  previousScore?: number;
}

const CATEGORY_LABELS: Record<keyof CategoryScores, string> = {
  title: 'Title',
  metaDescription: 'Meta Description',
  headings: 'Headings',
  content: 'Content',
  technical: 'Technical',
  images: 'Images',
};

function ProgressBar({ value, max = 20, delay = 0 }: { value: number; max?: number; delay?: number }) {
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setFilled(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const barTone = pct >= 75 ? 'bg-brand-500' : pct >= 50 ? 'bg-amber-400' : 'bg-rose-400';

  return (
    <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
      <div
        className={cn('h-full rounded-full transition-all duration-[1200ms] ease-out', barTone)}
        style={{ width: filled ? `${pct}%` : '0%' }}
      />
    </div>
  );
}

export function ScoreBadge({ score, categoryScores, previousScore }: ScoreBadgeProps) {
  const delta = previousScore !== undefined ? score - previousScore : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center">
        <ScoreRing score={score} size={180} />
        {delta !== null && (
          <div className="mt-4 inline-flex items-center gap-1.5 text-[13px]">
            <span className={cn(
              'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono font-semibold text-[12px]',
              delta > 0  && 'text-brand-300 bg-brand-500/10 border-brand-500/20',
              delta < 0  && 'text-rose-300 bg-rose-500/10 border-rose-500/20',
              delta === 0 && 'text-zinc-400 bg-white/5 border-white/10',
            )}>
              {delta > 0  && <TrendingUp className="h-3 w-3" />}
              {delta < 0  && <TrendingDown className="h-3 w-3" />}
              {delta === 0 && <Minus className="h-3 w-3" />}
              {delta > 0 ? `+${delta}` : delta}
            </span>
            <span className="text-zinc-500">vs. previous · <span className="font-mono">{previousScore}</span></span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {(Object.entries(categoryScores) as [keyof CategoryScores, number][]).map(([key, val], i) => (
          <div key={key} className="flex flex-col gap-1.5 animate-slide-up" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-zinc-300">{CATEGORY_LABELS[key]}</span>
              <span className="font-mono tabular-nums text-zinc-400">
                <span className="text-zinc-100 font-semibold">{val}</span>
                <span className="text-zinc-600">/20</span>
              </span>
            </div>
            <ProgressBar value={val} max={20} delay={200 + i * 120} />
          </div>
        ))}
      </div>
    </div>
  );
}
