'use client';

import { useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  initialLogin: string | null;
  initialKey: string | null;
}

export function SerpSettingsPanel({ initialLogin, initialKey }: Props) {
  const [login, setLogin] = useState(initialLogin ?? '');
  const [key, setKey] = useState(initialKey ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/integrations/serp/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataforseoLogin: login || null,
          dataforseoKey: key || null,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/[0.07] bg-zinc-900/40 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-white/[0.04] border border-white/[0.08] inline-flex items-center justify-center shrink-0">
            {/* Search / SERP icon */}
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </div>
          <div>
            <div className="text-[14px] font-semibold text-zinc-100">Competitor SERP API</div>
            <div className="text-[12px] text-zinc-500">DataForSEO credentials for competitor discovery</div>
          </div>
        </div>
      </div>

      <div className="px-6 py-5 flex flex-col gap-5">
        <p className="text-[13.5px] text-zinc-400 leading-relaxed">
          Connect your{' '}
          <a
            href="https://app.dataforseo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-400 hover:text-brand-300 transition"
          >
            DataForSEO
          </a>{' '}
          account to enable competitor discovery. When set, ProSEOr will look up who ranks for your target keywords and surface competitive gaps in your analysis.
        </p>

        {/* Login field */}
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-zinc-500 mb-2">
            DataForSEO login (email)
          </label>
          <input
            type="text"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="you@example.com"
            autoComplete="username"
            className="w-full h-10 rounded-lg bg-zinc-900 border border-white/[0.08] px-3.5 text-[13px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-brand-500/50 transition"
          />
        </div>

        {/* Key field */}
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-zinc-500 mb-2">
            DataForSEO API key
          </label>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="••••••••••••••••"
            autoComplete="off"
            className="w-full h-10 rounded-lg bg-zinc-900 border border-white/[0.08] px-3.5 text-[13px] text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-brand-500/50 transition"
          />
          <p className="mt-1.5 text-[11.5px] text-zinc-600">
            Find your API key in the{' '}
            <a
              href="https://app.dataforseo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-500 hover:text-zinc-400 transition"
            >
              DataForSEO dashboard <ExternalLink className="inline h-2.5 w-2.5" />
            </a>
          </p>
        </div>

        {error && (
          <p className="text-[12.5px] text-rose-400 bg-rose-500/5 border border-rose-500/15 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={handleSave}
            disabled={saving}
            className={cn(
              'inline-flex items-center gap-2 h-9 px-4 rounded-lg text-[13px] font-medium transition',
              saved
                ? 'bg-brand-500/15 text-brand-300 border border-brand-500/30'
                : 'bg-brand-500 hover:bg-brand-400 text-zinc-950',
              saving && 'opacity-60',
            )}
          >
            {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : null}
            {saved ? '✓ Saved' : 'Save credentials'}
          </button>
        </div>
      </div>
    </div>
  );
}
