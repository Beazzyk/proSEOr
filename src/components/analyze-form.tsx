'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Search, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { toast } from 'sonner';

const FormSchema = z.object({
  url: z.string().url('Please enter a valid URL (e.g. https://example.com)'),
  targetKeyword: z.string().max(100).optional(),
});

type FormValues = z.infer<typeof FormSchema>;

interface AnalyzeResponse {
  analysisId: string;
  error?: string;
  code?: string;
}

export function AnalyzeForm() {
  const router = useRouter();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { url: '', targetKeyword: '' },
  });

  async function onSubmit(values: FormValues) {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: values.url, targetKeyword: values.targetKeyword || undefined }),
      });

      const data = (await response.json()) as AnalyzeResponse;

      if (!response.ok) {
        if (response.status === 429) {
          toast.error('Monthly limit reached. Upgrade to Pro for unlimited analyses.');
        } else {
          toast.error(data.error ?? 'Analysis failed. Please try again.');
        }
        return;
      }

      router.push(`/dashboard/analysis/${data.analysisId}`);
    } catch {
      toast.error('Network error. Please check your connection and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  if (isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg font-medium text-muted-foreground">Analyzing your page…</p>
        <p className="text-sm text-muted-foreground">This may take up to 30 seconds.</p>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Page URL</FormLabel>
              <FormControl>
                <Input
                  placeholder="https://example.com/your-page"
                  type="url"
                  autoFocus
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          Advanced options
        </button>

        {showAdvanced && (
          <FormField
            control={form.control}
            name="targetKeyword"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target keyword (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. seo tools" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <Button type="submit" className="w-full" disabled={isAnalyzing}>
          <Search className="mr-2 h-4 w-4" />
          Analyze Page
        </Button>
      </form>
    </Form>
  );
}
