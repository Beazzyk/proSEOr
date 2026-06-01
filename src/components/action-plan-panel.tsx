'use client';

import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ActionPlanAction } from '@/modules/action-plan/types';

interface Props {
  actions: ActionPlanAction[];
}

const IMPACT_CONFIG = {
  High:   { label: 'High Impact',   color: 'text-brand-300 bg-brand-500/10 border-brand-500/20' },
  Medium: { label: 'Med Impact',    color: 'text-amber-300 bg-amber-500/10 border-amber-500/20' },
  Low:    { label: 'Low Impact',    color: 'text-zinc-400  bg-zinc-500/10  border-zinc-500/20'  },
} as const;

export function ActionPlanPanel({ actions }: Props) {
  if (!actions || actions.length === 0) return null;

  return (
    <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
        <div className="h-5 w-5 rounded bg-brand-500/15 border border-brand-500/20 inline-flex items-center justify-center shrink-0">
          <Zap className="h-3 w-3 text-brand-300" />
        </div>
        <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">
          Action Plan
        </div>
        <div className="ml-auto text-[11px] text-zinc-600">Top 3 actions</div>
      </div>

      {/* Action cards */}
      <div className="divide-y divide-white/[0.04]">
        {actions.map((action, i) => (
          <div key={i} className="px-5 py-4 flex flex-col gap-2">
            {/* Row 1: number + title + impact badge */}
            <div className="flex items-start gap-3">
              {/* Action number */}
              <span className="shrink-0 mt-0.5 h-5 w-5 rounded-full bg-white/[0.06] border border-white/[0.08] inline-flex items-center justify-center text-[11px] font-semibold text-zinc-400">
                {i + 1}
              </span>
              {/* Title */}
              <span className="flex-1 text-[14px] font-semibold text-zinc-100 leading-snug">
                {action.title}
              </span>
              {/* Impact badge */}
              {IMPACT_CONFIG[action.impact] && (
                <span
                  className={cn(
                    'shrink-0 inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium',
                    IMPACT_CONFIG[action.impact].color,
                  )}
                >
                  {IMPACT_CONFIG[action.impact].label}
                </span>
              )}
            </div>
            {/* Row 2: rationale */}
            <p className="ml-8 text-[12.5px] text-zinc-400 leading-relaxed">
              {action.rationale}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
