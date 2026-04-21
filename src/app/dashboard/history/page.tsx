import Link from 'next/link';
import { requireAuth } from '@/modules/auth/index';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

interface SearchParams {
  page?: string;
}

interface PageProps {
  searchParams: Promise<SearchParams>;
}

interface AnalysisRow {
  id: string;
  url: string;
  score: number;
  created_at: string;
}

function scoreColor(score: number): string {
  if (score >= 80) return 'bg-green-100 text-green-700';
  if (score >= 60) return 'bg-amber-100 text-amber-700';
  return 'bg-red-100 text-red-700';
}

export default async function HistoryPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const offset = (page - 1) * PAGE_SIZE;

  const user = await requireAuth();
  const supabase = await createClient();

  const { data: rows, count } = await supabase
    .from('analyses')
    .select('id, url, score, created_at', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  const analyses = (rows ?? []) as AnalysisRow[];
  const total = count ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (analyses.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-8 text-3xl font-bold tracking-tight">Analysis History</h1>
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-muted-foreground">No analyses yet.</p>
          <Button asChild>
            <Link href="/dashboard/analysis">Analyze your first page</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Analysis History</h1>
        <Button asChild size="sm">
          <Link href="/dashboard/analysis">New Analysis</Link>
        </Button>
      </div>

      <div className="space-y-3">
        {analyses.map((row) => (
          <Link
            key={row.id}
            href={`/dashboard/analysis/${row.id}`}
            className="flex items-center justify-between rounded-lg border bg-card px-4 py-3 hover:bg-muted/50 transition-colors"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{row.url}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {new Date(row.created_at).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
            </div>
            <div className="ml-4 flex items-center gap-2">
              <Badge className={cn('font-mono text-xs', scoreColor(row.score))}>
                {row.score}
              </Badge>
            </div>
          </Link>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          {page > 1 && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/dashboard/history?page=${page - 1}`}>← Previous</Link>
            </Button>
          )}
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/dashboard/history?page=${page + 1}`}>Next →</Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
