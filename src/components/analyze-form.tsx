'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link2, ArrowRight, ChevronRight, ChevronDown, Zap, ShieldCheck, History, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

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

const EXAMPLE_URLS = ['stripe.com/pricing', 'notion.so/product', 'your-site.com/blog/post'];

const STEPS = [
  { label: 'Fetching page',           sub: 'Crawling HTML, headers, and metadata' },
  { label: 'Analyzing SEO signals',   sub: 'Evaluating ranking factors' },
  { label: 'Generating AI rewrites',  sub: 'Teaching Claude about your page' },
  { label: 'Computing final score',   sub: 'Assembling the report' },
];

function LoadingState({ url }: { url: string }) {
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const times = [900, 1400, 1700, 800];
    let cum = 0;
    const timers = times.map((t, i) => { cum += t; return setTimeout(() => setStep(i + 1), cum); });
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => { timers.forEach(clearTimeout); clearInterval(tick); };
  }, []);

  const pct = Math.min(100, (elapsed / 30) * 100);

  return (
    <div className="relative w-full max-w-[560px]">
      <div className="rounded-xl border border-white/[0.07] bg-zinc-900/40 backdrop-blur-sm p-8 animate-slide-up">
        <div className="flex items-center gap-2 mb-6">
          <div className="h-8 w-8 rounded-lg bg-brand-500/15 border border-brand-500/30 inline-flex items-center justify-center shrink-0">
            <Loader2 className="h-3.5 w-3.5 text-brand-300 animate-spin" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold text-zinc-100">Running analysis</div>
            <div className="text-[11.5px] text-zinc-500 font-mono truncate">{url || 'your-page.com'}</div>
          </div>
          <div className="font-mono text-[12px] text-zinc-400 tabular-nums shrink-0">
            {String(elapsed).padStart(2, '0')}s <span className="text-zinc-600">/ ~30s</span>
          </div>
        </div>

        <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden mb-7">
          <div
            className="h-full bg-gradient-to-r from-brand-500 to-brand-300 rounded-full transition-all duration-1000"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex flex-col gap-4">
          {STEPS.map((s, i) => {
            const state = i < step ? 'done' : i === step ? 'active' : 'wait';
            return (
              <div key={s.label} className="flex items-start gap-3">
                <div className={cn(
                  'mt-0.5 h-6 w-6 rounded-full inline-flex items-center justify-center transition-all shrink-0',
                  state === 'done'   && 'bg-brand-500/20 text-brand-300 border border-brand-500/40',
                  state === 'active' && 'bg-brand-500/15 text-brand-300 border border-brand-500/40 shadow-[0_0_0_4px_rgba(16,185,129,.12)]',
                  state === 'wait'   && 'bg-white/[0.03] text-zinc-600 border border-white/[0.08]',
                )}>
                  {state === 'done'   && <Check className="h-3 w-3" />}
                  {state === 'active' && <Loader2 className="h-3 w-3 animate-spin" />}
                  {state === 'wait'   && <span className="font-mono text-[10px] tabular-nums">{i + 1}</span>}
                </div>
                <div>
                  <div className={cn(
                    'text-[13.5px] font-medium transition flex items-center gap-2',
                    state === 'done'   && 'text-zinc-300',
                    state === 'active' && 'text-zinc-100',
                    state === 'wait'   && 'text-zinc-500',
                  )}>
                    {s.label}
                    {state === 'active' && (
                      <span className="inline-flex gap-0.5">
                        {[0, 200, 400].map((delay) => (
                          <span key={delay} className="w-1 h-1 rounded-full bg-brand-400 animate-pulse-soft" style={{ animationDelay: `${delay}ms` }} />
                        ))}
                      </span>
                    )}
                  </div>
                  <div className={cn('text-[12px] mt-0.5', state === 'wait' ? 'text-zinc-700' : 'text-zinc-500')}>{s.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AnalyzeForm() {
  const router = useRouter();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { url: '', targetKeyword: '' },
  });

  const urlValue = watch('url');

  async function onSubmit(values: FormValues) {
    setCurrentUrl(values.url);
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: values.url, targetKeyword: values.targetKeyword ?? undefined }),
      });
      const data = (await response.json()) as AnalyzeResponse;
      if (!response.ok) {
        if (response.status === 429) toast.error('Monthly limit reached.');
        else toast.error(data.error ?? 'Analysis failed. Please try again.');
        setIsAnalyzing(false);
        return;
      }
      router.push(`/dashboard/analysis/${data.analysisId}`);
    } catch {
      toast.error('Network error. Please check your connection.');
      setIsAnalyzing(false);
    }
  }

  if (isAnalyzing) return <LoadingState url={currentUrl} />;

  return (
    <div className="relative w-full max-w-[720px]">
      <div className="text-center mb-10 animate-fade-in">
        <div className="mb-4 inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border bg-brand-500/10 text-brand-300 border-brand-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse-soft" />
          Powered by Claude
        </div>
        <h1 className="text-[28px] sm:text-[38px] font-semibold tracking-tight leading-[1.1] text-zinc-50 mb-3">
          What page are we<br />optimizing today?
        </h1>
        <p className="text-[15px] text-zinc-400 max-w-[520px] mx-auto">
          Paste a URL. We&apos;ll crawl the page, score it 0–100, and rewrite the title, meta and H1 — with reasoning.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="relative rounded-2xl border border-white/[0.08] bg-zinc-900/60 backdrop-blur-xl p-2 emerald-glow animate-slide-up" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center gap-2 rounded-xl bg-zinc-950/60 px-4">
            <Link2 className="h-[18px] w-[18px] text-zinc-500 shrink-0" />
            <input
              type="url"
              placeholder="https://example.com/page-to-analyze"
              autoFocus
              className="flex-1 h-14 bg-transparent text-[15.5px] text-zinc-100 placeholder:text-zinc-600 focus:outline-none font-mono"
              {...register('url')}
            />
            <button
              type="submit"
              className="h-10 px-4 text-sm inline-flex items-center gap-2 font-medium rounded-lg bg-brand-500 hover:bg-brand-400 text-zinc-950 transition shrink-0"
            >
              Analyze <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {errors.url && (
          <p className="mt-2 text-center text-[12px] text-rose-400">{errors.url.message}</p>
        )}
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[12px] animate-fade-in" style={{ animationDelay: '300ms' }}>
        <span className="text-zinc-500">Try:</span>
        {EXAMPLE_URLS.map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => setValue('url', 'https://' + u)}
            className="font-mono text-[11.5px] px-2.5 py-1 rounded-full border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] hover:border-white/[0.12] text-zinc-400 hover:text-zinc-100 transition"
          >
            {u}
          </button>
        ))}
      </div>

      <details
        onToggle={(e) => setShowAdvanced((e.target as HTMLDetailsElement).open)}
        className="mt-8 rounded-xl border border-white/[0.06] bg-white/[0.02] animate-fade-in"
        style={{ animationDelay: '500ms' }}
      >
        <summary className="flex items-center gap-2 px-4 py-3 text-[13px] text-zinc-400 hover:text-zinc-200 transition">
          {showAdvanced ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          <span className="font-medium">Advanced options</span>
          <span className="text-zinc-600 text-[12px]">— target keyword</span>
        </summary>
        <div className="px-4 pb-4 pt-1">
          <label className="flex flex-col gap-1.5">
            <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Target keyword</span>
            <input
              type="text"
              placeholder="e.g. ergonomic chair"
              className="h-11 rounded-lg bg-zinc-900/60 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 px-3.5 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 transition"
              {...register('targetKeyword')}
            />
          </label>
        </div>
      </details>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-3 text-center animate-fade-in" style={{ animationDelay: '700ms' }}>
        {[
          { icon: Zap, label: '~30 second analysis' },
          { icon: ShieldCheck, label: 'Prompt-injection hardened' },
          { icon: History, label: 'Saved to your history' },
        ].map(({ icon: Icon, label }) => (
          <div key={label} className="inline-flex items-center justify-center gap-2 text-[12px] text-zinc-500">
            <Icon className="h-[13px] w-[13px] text-brand-400" />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
