'use client';

import { useState, useEffect } from 'react';
import { ExternalLink, CheckCircle2, XCircle, RefreshCw, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  isConnected: boolean;
  connectedAt?: string;
  gscSiteUrl: string | null;
  ga4PropertyId: string | null;
  ga4PropertyName: string | null;
}

interface GscSite { siteUrl: string; permissionLevel: string }
interface Ga4Property { name: string; displayName: string; websiteUri: string }

export function GoogleSettingsPanel({ isConnected, connectedAt, gscSiteUrl, ga4PropertyId, ga4PropertyName }: Props) {
  const [loading, setLoading] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [gscSites, setGscSites] = useState<GscSite[]>([]);
  const [ga4Properties, setGa4Properties] = useState<Ga4Property[]>([]);
  const [sitesLoading, setSitesLoading] = useState(false);

  const [selectedGsc, setSelectedGsc] = useState(gscSiteUrl ?? '');
  const [selectedGa4Id, setSelectedGa4Id] = useState(ga4PropertyId ?? '');
  const [selectedGa4Name, setSelectedGa4Name] = useState(ga4PropertyName ?? '');

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isConnected) loadSites();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected]);

  async function loadSites() {
    setSitesLoading(true);
    try {
      const res = await fetch('/api/integrations/google/sites');
      if (!res.ok) throw new Error('Failed to load sites');
      const data = await res.json() as { gscSites: GscSite[]; ga4Properties: Ga4Property[] };
      setGscSites(data.gscSites);
      setGa4Properties(data.ga4Properties);
    } catch {
      setError('Could not load your Google sites. Check your connection.');
    } finally {
      setSitesLoading(false);
    }
  }

  async function handleConnect() {
    setLoading(true);
    window.location.href = '/api/auth/google';
  }

  async function handleDisconnect() {
    if (!confirm('Disconnect Google? Analysis will no longer use Search Console or Analytics data.')) return;
    setDisconnecting(true);
    await fetch('/api/integrations/google', { method: 'DELETE' });
    window.location.reload();
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/integrations/google/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gscSiteUrl: selectedGsc || null,
          ga4PropertyId: selectedGa4Id || null,
          ga4PropertyName: selectedGa4Name || null,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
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
            {/* Google G */}
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
          </div>
          <div>
            <div className="text-[14px] font-semibold text-zinc-100">Google Integration</div>
            <div className="text-[12px] text-zinc-500">Search Console + Analytics</div>
          </div>
        </div>
        {isConnected ? (
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-brand-400" />
            <span className="text-[12.5px] text-brand-400 font-medium">Connected</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-zinc-600" />
            <span className="text-[12.5px] text-zinc-500">Not connected</span>
          </div>
        )}
      </div>

      <div className="px-6 py-5 flex flex-col gap-5">
        {!isConnected ? (
          <>
            <p className="text-[13.5px] text-zinc-400 leading-relaxed">
              Connect your Google account to enrich every analysis with real search data — actual ranking keywords, positions, CTR, and traffic metrics from the pages you analyze.
            </p>
            <ul className="flex flex-col gap-2 text-[13px] text-zinc-500">
              {[
                'Top queries & ranking positions from Search Console',
                'Session counts, bounce rate & traffic from GA4',
                'Claude uses real keywords instead of guessed ones',
                'Results page shows live data panel',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <span className="text-brand-400 mt-0.5 shrink-0">✓</span> {t}
                </li>
              ))}
            </ul>
            <button
              onClick={handleConnect}
              disabled={loading}
              className="self-start inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-white hover:bg-zinc-100 text-zinc-900 text-[13.5px] font-semibold transition disabled:opacity-60"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
              )}
              Sign in with Google
            </button>
          </>
        ) : (
          <>
            {connectedAt && (
              <p className="text-[12.5px] text-zinc-500">
                Connected on {new Date(connectedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            )}

            {/* GSC site selector */}
            <div>
              <label className="block text-[11.5px] uppercase tracking-wider text-zinc-500 mb-2">
                Search Console property
              </label>
              {sitesLoading ? (
                <div className="h-10 rounded-lg bg-white/[0.03] border border-white/[0.08] flex items-center px-3.5 gap-2 text-[13px] text-zinc-500">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Loading your sites…
                </div>
              ) : (
                <div className="relative">
                  <select
                    value={selectedGsc}
                    onChange={(e) => setSelectedGsc(e.target.value)}
                    className="w-full h-10 rounded-lg bg-zinc-900 border border-white/[0.08] px-3.5 pr-8 text-[13px] text-zinc-200 appearance-none focus:outline-none focus:border-brand-500/50 transition"
                  >
                    <option value="">— Select a property —</option>
                    {gscSites.map((s) => (
                      <option key={s.siteUrl} value={s.siteUrl}>{s.siteUrl}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                </div>
              )}
              <p className="mt-1.5 text-[11.5px] text-zinc-600">
                Choose the property that matches the pages you analyze.
                {gscSites.length === 0 && !sitesLoading && (
                  <span className="text-amber-400"> No verified sites found in your Search Console account.</span>
                )}
              </p>
            </div>

            {/* GA4 property selector */}
            <div>
              <label className="block text-[11.5px] uppercase tracking-wider text-zinc-500 mb-2">
                Google Analytics 4 property
              </label>
              {sitesLoading ? (
                <div className="h-10 rounded-lg bg-white/[0.03] border border-white/[0.08] flex items-center px-3.5 gap-2 text-[13px] text-zinc-500">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Loading properties…
                </div>
              ) : (
                <div className="relative">
                  <select
                    value={selectedGa4Id}
                    onChange={(e) => {
                      const prop = ga4Properties.find((p) => p.name === e.target.value);
                      setSelectedGa4Id(e.target.value);
                      setSelectedGa4Name(prop?.displayName ?? '');
                    }}
                    className="w-full h-10 rounded-lg bg-zinc-900 border border-white/[0.08] px-3.5 pr-8 text-[13px] text-zinc-200 appearance-none focus:outline-none focus:border-brand-500/50 transition"
                  >
                    <option value="">— Select a property —</option>
                    {ga4Properties.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.displayName}{p.websiteUri ? ` (${p.websiteUri})` : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                </div>
              )}
              <p className="mt-1.5 text-[11.5px] text-zinc-600">
                GA4 traffic data will be shown in analysis results.
                {ga4Properties.length === 0 && !sitesLoading && (
                  <span className="text-amber-400"> No GA4 properties found. Make sure you have access in Google Analytics.</span>
                )}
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
                {saved ? '✓ Saved' : 'Save settings'}
              </button>
              <button
                onClick={() => loadSites()}
                disabled={sitesLoading}
                className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-white/[0.08] hover:bg-white/[0.04] text-[12.5px] text-zinc-400 transition"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', sitesLoading && 'animate-spin')} />
                Refresh
              </button>
              <button
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="ml-auto inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-rose-500/20 hover:bg-rose-500/10 text-[12.5px] text-rose-400 transition"
              >
                {disconnecting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : null}
                Disconnect Google
              </button>
            </div>

            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] text-zinc-600 hover:text-zinc-400 transition"
            >
              Open Search Console <ExternalLink className="h-3 w-3" />
            </a>
          </>
        )}
      </div>
    </div>
  );
}
