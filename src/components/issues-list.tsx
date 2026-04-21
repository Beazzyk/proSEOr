import { cn } from '@/lib/utils';
import type { Issue } from '@/modules/analyzer/types';

interface IssuesListProps {
  issues: Issue[];
}

const SEVERITY_ORDER: Issue['severity'][] = ['Critical', 'Warning', 'Info'];

const SEVERITY_STYLES: Record<Issue['severity'], string> = {
  Critical: 'bg-red-100 text-red-700 border-red-200',
  Warning: 'bg-amber-100 text-amber-700 border-amber-200',
  Info: 'bg-blue-50 text-blue-700 border-blue-200',
};

export function IssuesList({ issues }: IssuesListProps) {
  if (issues.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No issues found. Great job!</p>
    );
  }

  const grouped = SEVERITY_ORDER.reduce<Record<Issue['severity'], Issue[]>>(
    (acc, sev) => {
      acc[sev] = issues.filter((i) => i.severity === sev);
      return acc;
    },
    { Critical: [], Warning: [], Info: [] },
  );

  return (
    <div className="space-y-4">
      {SEVERITY_ORDER.map((severity) => {
        const group = grouped[severity];
        if (!group || group.length === 0) return null;
        return (
          <div key={severity}>
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {severity} ({group.length})
            </h3>
            <ul className="space-y-2">
              {group.map((issue) => (
                <li
                  key={issue.id}
                  className={cn(
                    'flex items-start gap-3 rounded-md border px-3 py-2 text-sm',
                    SEVERITY_STYLES[issue.severity],
                  )}
                >
                  <span className="mt-0.5 flex-shrink-0 font-medium capitalize">{issue.field}</span>
                  <span>{issue.message}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
