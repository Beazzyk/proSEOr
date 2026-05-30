import { XCircle, AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Issue } from '@/modules/analyzer/types';

interface IssuesListProps {
  issues: Issue[];
}

const SEVERITY_ORDER: Issue['severity'][] = ['Critical', 'Warning', 'Info'];

const SEVERITY_CONFIG: Record<Issue['severity'], { label: string; icon: typeof XCircle; cls: string }> = {
  Critical: { label: 'Critical',    icon: XCircle,       cls: 'text-rose-400' },
  Warning:  { label: 'Warnings',    icon: AlertTriangle, cls: 'text-amber-400' },
  Info:     { label: 'Information', icon: Info,          cls: 'text-sky-400' },
};

const ITEM_STYLES: Record<Issue['severity'], string> = {
  Critical: 'bg-rose-500/10 border-rose-500/15 text-rose-300',
  Warning:  'bg-amber-500/10 border-amber-500/15 text-amber-300',
  Info:     'bg-sky-500/10 border-sky-500/15 text-sky-300',
};

export function IssuesList({ issues }: IssuesListProps) {
  if (issues.length === 0) {
    return (
      <p className="text-sm text-zinc-500 py-4">No issues found. Great job!</p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {SEVERITY_ORDER.map((severity) => {
        const config = SEVERITY_CONFIG[severity];
        const Icon = config.icon;
        const items = issues.filter((i) => i.severity === severity);
        if (items.length === 0) return null;

        return (
          <div key={severity}>
            <div className="flex items-center gap-2 mb-2.5">
              <Icon className={cn('h-3.5 w-3.5', config.cls)} />
              <div className="text-[12px] uppercase tracking-[0.14em] text-zinc-400 font-medium">{config.label}</div>
              <div className="font-mono text-[11px] text-zinc-500">({items.length})</div>
              <div className="flex-1 h-px bg-white/[0.05]" />
            </div>
            <div className="flex flex-col gap-1.5">
              {items.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start gap-3 rounded-lg border border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.04] transition px-3.5 py-3"
                >
                  <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', config.cls)} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] text-zinc-100 leading-snug">{issue.message}</div>
                    {issue.suggestion && (
                      <div className="mt-2 text-[12px] text-zinc-400 leading-relaxed border-l-2 border-white/[0.08] pl-3">
                        {issue.suggestion}
                      </div>
                    )}
                    <div className="mt-2 flex items-center gap-2 text-[11px] text-zinc-500">
                      <span className="font-mono bg-white/[0.04] border border-white/[0.06] rounded px-1.5 py-px">{issue.field}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
