'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

interface RewriteCardProps {
  label: string;
  original: string;
  rewrite: string;
  reasoning: string;
}

export function RewriteCard({ label, original, rewrite, reasoning }: RewriteCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rewrite);
    } catch {
      const el = document.createElement('textarea');
      el.value = rewrite;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{label}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Current
          </p>
          <p className="rounded-md bg-muted px-3 py-2 text-sm">{original || '(not set)'}</p>
        </div>

        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            AI Optimized
          </p>
          <div className="rounded-md border bg-background px-3 py-2 text-sm">
            <p>{rewrite}</p>
            <p className="mt-1 text-xs text-muted-foreground italic">{reasoning}</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-2 gap-1"
            onClick={handleCopy}
          >
            {copied ? (
              <><Check className="h-3 w-3" /> Copied!</>
            ) : (
              <><Copy className="h-3 w-3" /> Copy</>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
