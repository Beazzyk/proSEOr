import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, Globe, Gauge, Sparkles, History, Mail, MapPin, Send } from 'lucide-react';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';

export const metadata: Metadata = {
  title: 'ProSEOr — AI-Powered SEO Analysis & Rewrite Tool',
  description: 'Paste any URL and get a 0–100 SEO score across 5 categories, a full issue breakdown, and AI-written rewrites for your title, meta description, and H1 — powered by Claude.',
  keywords: ['SEO analysis', 'AI SEO tool', 'meta description rewrite', 'title tag optimizer', 'Claude AI', 'on-page SEO'],
  openGraph: {
    title: 'ProSEOr — AI-Powered SEO Analysis & Rewrite Tool',
    description: 'Paste a URL. Get a 0–100 SEO score and Claude-written rewrites for your title, meta and H1 in 30 seconds.',
    type: 'website',
    locale: 'en_US',
    siteName: 'ProSEOr',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ProSEOr — Fix your SEO in 30 seconds',
    description: 'AI-powered on-page SEO analysis. Score, issues, rewrites — all in one report.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  alternates: {
    canonical: '/',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'ProSEOr',
  description: 'AI-powered on-page SEO analysis tool. Scores pages 0–100 across five categories and generates Claude-written rewrites for title, meta description, and H1.',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  offers: [
    { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD' },
    { '@type': 'Offer', name: 'Pro',  price: '29', priceCurrency: 'USD', billingIncrement: 'Monthly' },
    { '@type': 'Offer', name: 'Team', price: '99', priceCurrency: 'USD', billingIncrement: 'Monthly' },
  ],
};

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen text-zinc-100">
        {/* Nav */}
        <nav className="sticky top-0 z-40 h-14 md:h-16 border-b border-white/[0.06] bg-zinc-950/70 backdrop-blur-xl">
          <div className="max-w-[1200px] mx-auto h-full px-4 md:px-6 flex items-center justify-between md:grid md:grid-cols-3">
            <Logo size={26} />
            <div className="hidden md:flex items-center justify-center gap-8 text-[13.5px] text-zinc-400">
              <a href="#product" className="hover:text-brand-400 transition font-medium">Product</a>
              <a href="#pricing" className="hover:text-brand-400 transition font-medium">Pricing</a>
              <a href="#contact" className="hover:text-brand-400 transition font-medium">Contact</a>
            </div>
            <div className="flex items-center gap-1.5 md:gap-2 justify-end">
              <ThemeToggle iconOnly />
              <Link
                href="/login"
                className="h-8 px-2.5 md:px-3 text-[12.5px] md:text-[13px] inline-flex items-center gap-1.5 font-medium rounded-lg hover:bg-white/5 text-zinc-300 hover:text-white transition"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="h-8 px-2.5 md:px-3 text-[12.5px] md:text-[13px] inline-flex items-center gap-1.5 font-medium rounded-lg bg-brand-500 hover:bg-brand-400 text-zinc-950 shadow-[0_4px_20px_-6px_rgba(16,185,129,.5)] transition"
              >
                <span className="hidden sm:inline">Get started</span>
                <span className="sm:hidden">Sign up</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </nav>

        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 grid-bg opacity-50 pointer-events-none" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-brand-500/[0.12] blur-[160px] rounded-full pointer-events-none" />

          <div className="relative max-w-[1200px] mx-auto px-4 md:px-6 pt-12 md:pt-24 pb-10 md:pb-16">
            <div className="grid grid-cols-12 gap-8 md:gap-10 items-center">
              <div className="col-span-12 lg:col-span-6 animate-fade-in">
                <div className="mb-5 inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border bg-brand-500/10 text-brand-300 border-brand-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse-soft" />
                  Powered by Claude AI
                </div>
                <h1 className="text-[36px] sm:text-[46px] md:text-[54px] leading-[1.06] font-semibold tracking-tight text-zinc-50">
                  Fix your SEO<br />
                  <span className="text-zinc-500">in 30 seconds,</span><br />
                  not 3 hours.
                </h1>
                <p className="mt-6 text-[16.5px] text-zinc-400 max-w-[520px] leading-relaxed">
                  Paste any URL. We score it 0–100 across five categories, surface every issue, and rewrite your title, meta description and H1 — with Claude&apos;s reasoning for every change.
                </p>
                <div className="mt-8 flex items-center gap-3">
                  <Link
                    href="/signup"
                    className="h-12 px-6 text-[15px] inline-flex items-center gap-2 font-medium rounded-lg bg-brand-500 hover:bg-brand-400 text-zinc-950 shadow-[0_4px_20px_-6px_rgba(16,185,129,.5)] hover:shadow-[0_8px_28px_-6px_rgba(16,185,129,.6)] transition"
                  >
                    Analyze your first page <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-zinc-500">
                  {[
                    'No credit card required',
                    '~30-second analysis',
                    'Prompt-injection hardened',
                    'Built on Next.js 15',
                  ].map((t) => (
                    <span key={t} className="inline-flex items-center gap-1.5">
                      <Check className="h-3 w-3 text-brand-400" /> {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Dashboard mockup */}
              <div className="col-span-12 lg:col-span-6 animate-slide-up">
                <LandingMockup />
              </div>
            </div>
          </div>
        </section>

        {/* Features / Product */}
        <section id="product" className="relative py-14 md:py-24 scroll-mt-20">
          <div className="max-w-[1200px] mx-auto px-4 md:px-6">
            <div className="max-w-[640px] mb-8 md:mb-14">
              <div className="text-[11px] uppercase tracking-[0.2em] text-brand-400 mb-3">What you get</div>
              <h2 className="text-[28px] md:text-[36px] font-semibold tracking-tight leading-tight">
                Every on-page SEO check, in one report.
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  Icon: Globe,
                  title: 'Page crawl & extraction',
                  body: 'Title tag, meta description, H1, H2 structure, and body content — all extracted server-side using Cheerio. No browser needed; results in seconds.',
                },
                {
                  Icon: Gauge,
                  title: 'Score & issue triage',
                  body: 'A weighted 0–100 score across 5 categories (title, meta, headings, content, technical) with every finding labelled Critical, Warning, or Info.',
                },
                {
                  Icon: Sparkles,
                  title: 'Claude AI rewrites',
                  body: 'Production-ready rewrites for your title tag, meta description, and H1 — each with a full explanation of the reasoning behind every change.',
                },
                {
                  Icon: History,
                  title: 'Full analysis history',
                  body: 'Every scan is saved to your account. Track score changes over time, revisit past reports, and re-run any URL with one click.',
                },
              ].map(({ Icon, title, body }, i) => (
                <div key={title} className="group relative rounded-2xl border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.03] hover:border-white/[0.12] p-6 transition-all">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-9 w-9 rounded-lg bg-brand-500/10 border border-brand-500/20 inline-flex items-center justify-center group-hover:bg-brand-500/20 transition">
                      <Icon className="h-4 w-4 text-brand-300" />
                    </div>
                    <div className="font-mono text-[11px] text-zinc-600">0{i + 1}</div>
                  </div>
                  <div className="text-[17px] font-semibold text-zinc-100 mb-1.5">{title}</div>
                  <p className="text-[13.5px] text-zinc-400 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="relative py-14 md:py-24 border-t border-white/[0.06]">
          <div className="max-w-[1000px] mx-auto px-4 md:px-6">
            <div className="max-w-[640px] mb-10 md:mb-16">
              <div className="text-[11px] uppercase tracking-[0.2em] text-brand-400 mb-3">How it works</div>
              <h2 className="text-[28px] md:text-[36px] font-semibold tracking-tight leading-tight">Four steps. Thirty seconds.</h2>
            </div>
            <div className="relative">
              <div className="absolute left-[23px] top-4 bottom-4 w-px bg-gradient-to-b from-brand-500/60 via-brand-500/30 to-transparent" />
              {[
                {
                  n: '01',
                  title: 'Paste your URL',
                  body: 'Any public page over HTTP or HTTPS. Optionally add a target keyword to sharpen the analysis.',
                },
                {
                  n: '02',
                  title: 'We extract the key signals',
                  body: 'Title tag, meta description, H1–H3 headings, word count, and keyword density — scored across five weighted categories.',
                },
                {
                  n: '03',
                  title: 'Claude rewrites',
                  body: 'You get a production-ready title, meta description, and H1 — each with a full paragraph explaining every editorial decision.',
                },
                {
                  n: '04',
                  title: 'Ship it',
                  body: 'Copy the rewrites straight into your CMS. Re-run the same URL later to measure how your score improved.',
                },
              ].map((s) => (
                <div key={s.n} className="relative flex gap-6 pb-10 last:pb-0">
                  <div className="relative z-10 h-12 w-12 rounded-xl bg-zinc-950 border-2 border-brand-500/40 inline-flex items-center justify-center font-mono font-semibold text-brand-300 text-[13px] shrink-0">
                    {s.n}
                  </div>
                  <div className="flex-1 pt-2">
                    <div className="text-[20px] font-semibold text-zinc-100 mb-1">{s.title}</div>
                    <div className="text-[14px] text-zinc-400 max-w-[560px] leading-relaxed">{s.body}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="relative py-16 md:py-28 border-t border-white/[0.06] scroll-mt-20">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-brand-500/10 blur-[140px] rounded-full pointer-events-none" />
          <div className="relative max-w-[960px] mx-auto px-4 md:px-6">
            <div className="text-center mb-12">
              <div className="text-[11px] uppercase tracking-[0.2em] text-brand-400 mb-3">Pricing</div>
              <h2 className="text-[30px] md:text-[42px] font-semibold tracking-tight leading-[1.1]">Simple. Per-scan. No seats.</h2>
              <p className="mt-4 text-[15px] text-zinc-400">Start free. Upgrade when you need more scans.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  name: 'Free',
                  price: '$0',
                  per: 'forever',
                  blurb: 'Try the full product, no card needed.',
                  features: ['3 analyses / month', 'Full AI rewrites', 'Score history'],
                  cta: 'Start free',
                  featured: false,
                },
                {
                  name: 'Pro',
                  price: '$29',
                  per: '/ month',
                  blurb: 'For solo marketers and SEO leads.',
                  features: ['200 analyses / month', 'Unlimited history', 'PDF exports', 'Priority processing'],
                  cta: 'Upgrade to Pro',
                  featured: true,
                },
                {
                  name: 'Team',
                  price: '$99',
                  per: '/ month',
                  blurb: 'For agencies and larger teams.',
                  features: ['Unlimited analyses', 'Bulk URL import', 'REST API access', 'Dedicated support'],
                  cta: 'Contact us',
                  featured: false,
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`relative rounded-2xl p-6 border transition ${
                    plan.featured
                      ? 'border-brand-500/40 bg-gradient-to-b from-brand-500/[0.08] to-transparent shadow-[0_0_40px_-8px_rgba(16,185,129,.25)]'
                      : 'border-white/[0.08] bg-white/[0.02]'
                  }`}
                >
                  {plan.featured && (
                    <div className="absolute top-0 right-4 -translate-y-1/2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-500/15 text-brand-300 border border-brand-500/30">
                        Most popular
                      </span>
                    </div>
                  )}
                  <div className="text-[13px] font-semibold text-zinc-100">{plan.name}</div>
                  <div className="text-[12.5px] text-zinc-500 mt-0.5">{plan.blurb}</div>
                  <div className="mt-5 flex items-baseline gap-1">
                    <div className="text-[36px] font-semibold tracking-tight">{plan.price}</div>
                    <div className="text-[12.5px] text-zinc-500">{plan.per}</div>
                  </div>
                  <ul className="mt-5 flex flex-col gap-2 text-[13px] text-zinc-300">
                    {plan.features.map((f) => (
                      <li key={f} className="inline-flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-brand-400 shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={plan.name === 'Team' ? '#contact' : '/signup'}
                    className={`mt-6 w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg text-[13px] font-medium transition ${
                      plan.featured
                        ? 'bg-brand-500 hover:bg-brand-400 text-zinc-950'
                        : 'border border-white/[0.10] hover:bg-white/[0.05] text-zinc-200'
                    }`}
                  >
                    {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
            <p className="mt-6 text-center text-[12px] text-zinc-600">
              Pro and Team features are rolling out progressively. Early access users get full access from day one.
            </p>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="relative py-14 md:py-24 border-t border-white/[0.06] scroll-mt-20">
          <div className="max-w-[1100px] mx-auto px-4 md:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
              <div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-brand-400 mb-3">Contact</div>
                <h2 className="text-[28px] md:text-[36px] font-semibold tracking-tight leading-tight">
                  Questions or a custom plan?<br />Let&apos;s talk.
                </h2>
                <p className="mt-4 text-[15px] text-zinc-400 leading-relaxed max-w-[460px]">
                  Agency pricing, bulk analysis needs, or early access to the API — reach out and we&apos;ll find a setup that fits.
                </p>
                <div className="mt-8 flex flex-col gap-3.5 text-[14px]">
                  {[
                    { Icon: Mail,   text: 'hello@proseor.app',   href: 'mailto:hello@proseor.app' },
                    { Icon: MapPin, text: 'Warsaw, Poland',       href: null },
                  ].map(({ Icon, text, href }) => (
                    href
                      ? (
                        <a key={text} href={href} className="inline-flex items-center gap-3 text-zinc-300 hover:text-brand-400 transition">
                          <span className="h-9 w-9 rounded-lg bg-brand-500/10 border border-brand-500/20 inline-flex items-center justify-center shrink-0">
                            <Icon className="h-[15px] w-[15px] text-brand-300" />
                          </span>
                          {text}
                        </a>
                      )
                      : (
                        <div key={text} className="inline-flex items-center gap-3 text-zinc-300">
                          <span className="h-9 w-9 rounded-lg bg-brand-500/10 border border-brand-500/20 inline-flex items-center justify-center shrink-0">
                            <Icon className="h-[15px] w-[15px] text-brand-300" />
                          </span>
                          {text}
                        </div>
                      )
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Name</span>
                    <input
                      type="text"
                      placeholder="Your name"
                      className="h-11 rounded-lg bg-white/[0.03] border border-white/[0.08] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-brand-500/60 transition"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[11px] text-zinc-500 uppercase tracking-wider">Email</span>
                    <input
                      type="email"
                      placeholder="you@company.com"
                      className="h-11 rounded-lg bg-white/[0.03] border border-white/[0.08] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-brand-500/60 transition"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-1.5 mb-3">
                  <span className="text-[11px] text-zinc-500 uppercase tracking-wider">How can we help?</span>
                  <textarea
                    rows={4}
                    placeholder="Tell us what you need…"
                    className="rounded-lg bg-white/[0.03] border border-white/[0.08] px-3.5 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-brand-500/60 transition resize-none"
                  />
                </label>
                <button
                  type="button"
                  className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 hover:bg-brand-400 text-zinc-950 text-[13px] font-medium transition"
                >
                  <Send className="h-3.5 w-3.5" /> Send message
                </button>
                <div className="mt-3 text-[11.5px] text-zinc-500 text-center">We reply within one business day.</div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/[0.06] py-8 md:py-10">
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center gap-4">
            <Logo size={22} />
            <div className="text-[12.5px] text-zinc-600">© 2026 ProSEOr · All rights reserved.</div>
            <div className="md:ml-auto flex items-center gap-5 text-[12.5px] text-zinc-500 flex-wrap justify-center">
              <span className="hover:text-zinc-200 transition cursor-not-allowed opacity-50" title="Coming soon">Privacy policy</span>
              <span className="hover:text-zinc-200 transition cursor-not-allowed opacity-50" title="Coming soon">Terms of service</span>
              <a href="#contact" className="hover:text-zinc-200 transition">Contact</a>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

function LandingMockup() {
  return (
    <div className="relative rounded-2xl border border-white/[0.08] bg-zinc-900/60 backdrop-blur-xl shadow-2xl overflow-hidden">
      <div className="h-8 flex items-center gap-1.5 px-3.5 border-b border-white/[0.06] bg-zinc-950/60">
        <span className="w-2.5 h-2.5 rounded-full bg-rose-500/60" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
        <span className="w-2.5 h-2.5 rounded-full bg-brand-500/60" />
        <span className="ml-3 text-[11px] font-mono text-zinc-500 truncate">dashboard / analysis / an_4f8a2b</span>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-4">
          <div className="relative w-[92px] h-[92px] shrink-0">
            <svg viewBox="0 0 92 92" className="-rotate-90 w-full h-full">
              <circle cx="46" cy="46" r="38" strokeWidth="8" stroke="currentColor" className="text-white/[0.06]" fill="none" />
              <circle cx="46" cy="46" r="38" strokeWidth="8" stroke="currentColor" fill="none" strokeLinecap="round"
                className="text-amber-400" strokeDasharray={238.76} strokeDashoffset={238.76 * 0.33} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono font-semibold text-[22px] text-amber-400">67</span>
            </div>
          </div>
          <div className="flex-1">
            <div className="text-[11px] uppercase tracking-[0.14em] text-zinc-500 mb-1">acme-widgets.com</div>
            <div className="text-[14px] font-semibold text-zinc-100">premium-ergonomic-chair</div>
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] text-brand-300 bg-brand-500/10 border border-brand-500/20 rounded-full px-2 py-0.5">
              ↑ +13 vs. previous scan
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-2">
          {[
            { label: 'Title', pct: 75 },
            { label: 'Meta', pct: 50 },
            { label: 'Headings', pct: 75 },
            { label: 'Content', pct: 60 },
            { label: 'Technical', pct: 75 },
          ].map((c) => (
            <div key={c.label}>
              <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={c.pct >= 75 ? 'h-full rounded-full bg-brand-400' : c.pct >= 50 ? 'h-full rounded-full bg-amber-400' : 'h-full rounded-full bg-rose-400'}
                  style={{ width: `${c.pct}%` }}
                />
              </div>
              <div className="mt-1.5 text-[10px] text-zinc-500 truncate">{c.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-lg border border-brand-500/25 bg-brand-500/[0.06] p-3">
          <div className="text-[10px] uppercase tracking-wider text-brand-300 font-medium mb-1">Claude-optimized title</div>
          <div className="text-[12.5px] text-zinc-100 leading-snug font-medium">
            Premium Ergonomic Office Chair | Lumbar Support | Acme
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {[
            { sev: 'Critical', n: 2, cls: 'text-rose-400' },
            { sev: 'Warning',  n: 3, cls: 'text-amber-400' },
            { sev: 'Info',     n: 2, cls: 'text-sky-400' },
          ].map((x) => (
            <div key={x.sev} className="flex-1 rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-1.5 flex items-center gap-1.5">
              <span className="text-[11px] text-zinc-400">{x.sev}</span>
              <span className={`ml-auto font-mono text-[11px] ${x.cls}`}>{x.n}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
