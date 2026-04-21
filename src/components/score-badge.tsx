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
};

function scoreColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-amber-500';
  return 'text-red-500';
}

function scoreBgColor(score: number): string {
  if (score >= 80) return 'bg-green-100 border-green-300';
  if (score >= 60) return 'bg-amber-50 border-amber-300';
  return 'bg-red-50 border-red-300';
}

function barColor(score: number, max = 20): string {
  const pct = (score / max) * 100;
  if (pct >= 80) return 'bg-green-500';
  if (pct >= 60) return 'bg-amber-400';
  return 'bg-red-400';
}

export function ScoreBadge({ score, categoryScores, previousScore }: ScoreBadgeProps) {
  const delta = previousScore !== undefined ? score - previousScore : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-6">
        <div
          className={cn(
            'flex h-32 w-32 flex-shrink-0 flex-col items-center justify-center rounded-full border-4',
            scoreBgColor(score),
          )}
        >
          <span className={cn('text-4xl font-bold', scoreColor(score))}>{score}</span>
          <span className="text-xs text-muted-foreground">/ 100</span>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">SEO Score</p>
          {delta !== null && (
            <p
              className={cn(
                'mt-1 text-sm font-medium',
                delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-500' : 'text-muted-foreground',
              )}
            >
              {delta > 0 ? `+${delta}` : delta} vs previous analysis
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {(Object.entries(categoryScores) as [keyof CategoryScores, number][]).map(([key, val]) => (
          <div key={key} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{CATEGORY_LABELS[key]}</span>
              <span className="font-medium">{val}/20</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted">
              <div
                className={cn('h-2 rounded-full', barColor(val))}
                style={{ width: `${(val / 20) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
