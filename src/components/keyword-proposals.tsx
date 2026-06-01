import { Lightbulb } from 'lucide-react';
import type { KeywordProposal } from '@/modules/ai/types';
import { cn } from '@/lib/utils';

interface Props {
  proposals: KeywordProposal[];
}

const INTENT_CONFIG = {
  transactional: { label: 'Transactional', color: 'text-brand-300 bg-brand-500/10 border-brand-500/20' },
  informational: { label: 'Informational', color: 'text-sky-300 bg-sky-500/10 border-sky-500/20' },
  navigational: { label: 'Navigational', color: 'text-violet-300 bg-violet-500/10 border-violet-500/20' },
} as const;

const DIFFICULTY_CONFIG = {
  low: { label: 'Low difficulty', color: 'text-brand-300' },
  medium: { label: 'Medium difficulty', color: 'text-amber-300' },
  high: { label: 'High difficulty', color: 'text-rose-300' },
} as const;

const SOURCE_CONFIG = {
  gsc_direct:       { label: 'GSC', color: 'text-brand-300 bg-brand-500/10 border-brand-500/20' },
  gsc_semantic:     { label: 'GSC~', color: 'text-sky-300 bg-sky-500/10 border-sky-500/20' },
  industry_pattern: { label: 'Industry', color: 'text-amber-300 bg-amber-500/10 border-amber-500/20' },
  inferred:         { label: 'AI', color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20' },
} as const;

const PRIORITY_CONFIG = {
  High:   { label: 'High Priority', color: 'text-brand-300 bg-brand-500/10 border-brand-500/20' },
  Medium: { label: 'Med Priority',  color: 'text-amber-300 bg-amber-500/10 border-amber-500/20' },
  Low:    { label: 'Low Priority',  color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20' },
} as const;

export function KeywordProposals({ proposals }: Props) {
  if (!proposals || proposals.length === 0) return null;

  return (
    <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
        <div className="h-5 w-5 rounded bg-amber-500/15 border border-amber-500/20 inline-flex items-center justify-center shrink-0">
          <Lightbulb className="h-3 w-3 text-amber-300" />
        </div>
        <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">Keyword Opportunities</div>
        <div className="ml-auto text-[11px] text-zinc-600">{proposals.length} proposals</div>
      </div>

      <div className="divide-y divide-white/[0.04]">
        {proposals.map((p, i) => (
          <div key={i} className="px-5 py-4 flex flex-col gap-2 hover:bg-white/[0.02] transition">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[14px] font-semibold text-zinc-100">{p.keyword}</span>
              <span className={cn('inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium', INTENT_CONFIG[p.intent].color)}>
                {INTENT_CONFIG[p.intent].label}
              </span>
              {p.source && SOURCE_CONFIG[p.source] && (
                <span className={cn('inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium', SOURCE_CONFIG[p.source].color)}>
                  {SOURCE_CONFIG[p.source].label}
                  {p.confidence !== undefined && (
                    <span className="ml-1 opacity-70">{p.confidence}</span>
                  )}
                </span>
              )}
              {p.priority && PRIORITY_CONFIG[p.priority] && (
                <span
                  className={cn(
                    'inline-flex items-center h-[18px] px-1.5 rounded border text-[10px] font-medium',
                    PRIORITY_CONFIG[p.priority].color,
                  )}
                >
                  {PRIORITY_CONFIG[p.priority].label}
                </span>
              )}
              <span className={cn('text-[11px] font-medium ml-auto', DIFFICULTY_CONFIG[p.difficulty].color)}>
                {DIFFICULTY_CONFIG[p.difficulty].label}
              </span>
            </div>
            <p className="text-[12.5px] text-zinc-400 leading-relaxed">{p.rationale}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
