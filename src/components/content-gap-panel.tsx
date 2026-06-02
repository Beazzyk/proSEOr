import { BookOpen } from 'lucide-react';
import type { ContentGapAnalysis } from '@/modules/content-gap/types';

interface Props {
  contentGapAnalysis: ContentGapAnalysis;
}

function ImpactBadge({ impact }: { impact: 'High' | 'Medium' | 'Low' }) {
  if (impact === 'High') {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border bg-rose-500/10 border-rose-500/15 text-rose-400">
        High
      </span>
    );
  }
  if (impact === 'Medium') {
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border bg-amber-500/10 border-amber-500/15 text-amber-400">
        Medium
      </span>
    );
  }
  return (
    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border bg-sky-500/10 border-sky-500/15 text-sky-400">
      Low
    </span>
  );
}

export function ContentGapPanel({ contentGapAnalysis }: Props) {
  if (!contentGapAnalysis || contentGapAnalysis.topics.length === 0) return null;

  const { topics } = contentGapAnalysis;
  const topicCount = topics.length;

  return (
    <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
        <div className="h-5 w-5 rounded bg-violet-500/15 border border-violet-500/20 inline-flex items-center justify-center shrink-0">
          <BookOpen className="h-3 w-3 text-violet-300" />
        </div>
        <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">
          Content Gap Analysis
        </div>
        <div className="ml-auto text-[11px] text-zinc-500 font-mono">
          {topicCount} missing topic{topicCount !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Topic list body */}
      <div className="px-5 pt-4 pb-2">
        {topics.map((topic) => (
          <div key={topic.topic} className="py-3 border-b border-white/[0.04] last:border-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="text-[13px] text-zinc-100 font-medium">{topic.topic}</div>
              <ImpactBadge impact={topic.impact} />
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">{topic.competitorCount}/3 competitors</span>
            <p className="text-[12.5px] text-zinc-400 leading-relaxed mt-1">{topic.rationale}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
