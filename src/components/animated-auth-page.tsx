'use client';

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Loader2, ArrowRight, ArrowLeft,
  Mail, Lock, Eye, EyeOff, AlertCircle, Check,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';

/* ── Schema ── */
const schema = z.object({
  email:    z.string().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});
type FormValues = z.infer<typeof schema>;

const strengthLabels = ['too short', 'weak', 'okay', 'strong', 'excellent'] as const;

/* ── CSS-custom-property helper for animation stagger ── */
function el(S: number, D?: number, li?: number): CSSProperties {
  return {
    '--S': S,
    ...(D  !== undefined && { '--D':  D  }),
    ...(li !== undefined && { '--li': li }),
  } as CSSProperties;
}

/* ── Shared class builders ── */
const inputBase = (hasError: boolean, pw = false) => cn(
  'w-full h-11 rounded-lg bg-white/5 border text-sm text-white placeholder:text-zinc-600 transition',
  'focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60',
  pw ? 'pl-10 pr-10' : 'pl-10 pr-3.5',
  hasError ? 'border-rose-500/60' : 'border-white/10',
);

const submitBtn = 'h-11 w-full inline-flex items-center justify-center gap-2 text-[14px] font-medium rounded-lg bg-brand-500 hover:bg-brand-400 text-zinc-950 transition disabled:opacity-50 disabled:pointer-events-none';

/* ══════════════════════════════════════════════════════════
   MAIN COMPONENT
   ══════════════════════════════════════════════════════════ */
export function AnimatedAuthPage({ initialMode = 'login' }: { initialMode?: 'login' | 'signup' }) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const active = mode === 'signup';

  /* ── Login state ── */
  const [loginLoading, setLoginLoading]   = useState(false);
  const [showLoginPw,  setShowLoginPw]    = useState(false);
  const {
    register: loginReg,
    handleSubmit: loginSubmit,
    formState: { errors: loginErrors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onLogin(values: FormValues) {
    setLoginLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) {
      setLoginLoading(false);
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        toast.error('Incorrect email or password.');
      } else if (error.message.toLowerCase().includes('email not confirmed')) {
        toast.error('Please confirm your email before logging in. Check your inbox.');
      } else {
        toast.error(error.message ?? 'Something went wrong. Please try again.');
      }
      return;
    }
    router.replace('/dashboard/analysis');
    router.refresh();
  }

  /* ── Signup state ── */
  const [signupLoading, setSignupLoading] = useState(false);
  const [showSignupPw,  setShowSignupPw]  = useState(false);
  const [signupPw,      setSignupPw]      = useState('');
  const {
    register: signupReg,
    handleSubmit: signupSubmit,
    formState: { errors: signupErrors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const pwStrength = Math.min(4, Math.floor(signupPw.length / 3));

  async function onSignup(values: FormValues) {
    setSignupLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signUp(values);
    if (error) {
      setSignupLoading(false);
      if (error.message.toLowerCase().includes('already registered')) {
        toast.error('An account with this email already exists. Sign in instead.');
      } else {
        toast.error('Something went wrong. Please try again.');
      }
      return;
    }
    router.replace('/dashboard/analysis');
    router.refresh();
  }

  /* ── Password strength bar ── */
  const PwStrength = () =>
    signupPw ? (
      <div className="mt-1">
        <div className="flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={cn(
                'h-1 flex-1 rounded-full transition-all',
                i < pwStrength
                  ? pwStrength >= 3 ? 'bg-brand-500' : pwStrength >= 2 ? 'bg-amber-400' : 'bg-rose-400'
                  : 'bg-white/[0.06]',
              )}
            />
          ))}
        </div>
        <p className="mt-1 text-[11px] text-zinc-500">
          Strength: <span className="text-zinc-300">{strengthLabels[pwStrength]}</span>
        </p>
      </div>
    ) : null;

  /* ─────────────────────────────────────────────────────────
     RENDER
     ───────────────────────────────────────────────────────── */
  return (
    <>
      {/* ═══════════════════════════════════════════════════
          MOBILE  (< lg)  — simple stacked form, no animation
          ═══════════════════════════════════════════════════ */}
      <div className="lg:hidden min-h-screen flex flex-col items-center justify-center p-6 bg-zinc-950 relative">
        <Link
          href="/"
          className="absolute top-6 left-6 text-zinc-500 hover:text-zinc-200 inline-flex items-center gap-1.5 text-[12.5px] transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>

        <div className="w-full max-w-[400px]">
          <div className="mb-8"><Logo size={28} /></div>

          {mode === 'login' ? (
            <>
              <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50">Sign in to your account</h1>
              <p className="mt-1.5 text-[13.5px] text-zinc-500">Welcome back to ProSEOr.</p>

              <form onSubmit={loginSubmit(onLogin)} className="mt-8 flex flex-col gap-4">
                {/* Email */}
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11.5px] text-zinc-400 font-medium">Email</span>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type="email" placeholder="you@company.com" autoComplete="email"
                      className={inputBase(!!loginErrors.email)}
                      {...loginReg('email')}
                    />
                    {loginErrors.email && <AlertCircle className="absolute right-3 h-3.5 w-3.5 text-rose-400" />}
                  </div>
                  {loginErrors.email && <p className="text-[11.5px] text-rose-400">{loginErrors.email.message}</p>}
                </label>

                {/* Password */}
                <label className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] text-zinc-400 font-medium">Password</span>
                    <span className="text-[11.5px] text-brand-400 hover:text-brand-300 cursor-pointer transition">Forgot?</span>
                  </div>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type={showLoginPw ? 'text' : 'password'} placeholder="••••••••" autoComplete="current-password"
                      className={inputBase(!!loginErrors.password, true)}
                      {...loginReg('password')}
                    />
                    <button type="button" onClick={() => setShowLoginPw(!showLoginPw)} className="absolute right-3 p-1 text-zinc-500 hover:text-zinc-200 transition">
                      {showLoginPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {loginErrors.password && <p className="text-[11.5px] text-rose-400">{loginErrors.password.message}</p>}
                </label>

                <button type="submit" disabled={loginLoading} className={cn(submitBtn, 'mt-1 h-12 text-[15px] shadow-[0_4px_20px_-6px_rgba(16,185,129,.5)]')}>
                  {loginLoading
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</>
                    : <>Sign in to ProSEOr <ArrowRight className="h-4 w-4" /></>}
                </button>
              </form>

              <p className="mt-6 text-center text-[13px] text-zinc-500">
                Don&apos;t have an account?{' '}
                <button onClick={() => setMode('signup')} className="text-brand-400 hover:text-brand-300 font-medium transition">
                  Sign up free
                </button>
              </p>
            </>
          ) : (
            <>
              <h1 className="text-[26px] font-semibold tracking-tight text-zinc-50">Create your account</h1>
              <p className="mt-1.5 text-[13.5px] text-zinc-500">Free to start — no credit card required.</p>

              <form onSubmit={signupSubmit(onSignup)} className="mt-8 flex flex-col gap-4">
                {/* Email */}
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11.5px] text-zinc-400 font-medium">Email</span>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type="email" placeholder="you@company.com" autoComplete="email"
                      className={inputBase(!!signupErrors.email)}
                      {...signupReg('email')}
                    />
                    {signupErrors.email && <AlertCircle className="absolute right-3 h-3.5 w-3.5 text-rose-400" />}
                  </div>
                  {signupErrors.email && <p className="text-[11.5px] text-rose-400">{signupErrors.email.message}</p>}
                </label>

                {/* Password */}
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11.5px] text-zinc-400 font-medium">Password</span>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type={showSignupPw ? 'text' : 'password'} placeholder="At least 8 characters" autoComplete="new-password"
                      className={inputBase(!!signupErrors.password, true)}
                      {...signupReg('password', { onChange: (e) => setSignupPw(e.target.value) })}
                    />
                    <button type="button" onClick={() => setShowSignupPw(!showSignupPw)} className="absolute right-3 p-1 text-zinc-500 hover:text-zinc-200 transition">
                      {showSignupPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <PwStrength />
                  {signupErrors.password && <p className="text-[11.5px] text-rose-400">{signupErrors.password.message}</p>}
                </label>

                <button type="submit" disabled={signupLoading} className={cn(submitBtn, 'mt-1 h-12 text-[15px] shadow-[0_4px_20px_-6px_rgba(16,185,129,.5)]')}>
                  {signupLoading
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
                    : <>Create account <ArrowRight className="h-4 w-4" /></>}
                </button>
              </form>

              <p className="mt-6 text-center text-[13px] text-zinc-500">
                Already have an account?{' '}
                <button onClick={() => setMode('login')} className="text-brand-400 hover:text-brand-300 font-medium transition">
                  Sign in
                </button>
              </p>
              <p className="mt-4 text-center text-[11.5px] text-zinc-600">
                By creating an account you agree to our{' '}
                <span className="underline hover:text-zinc-300 cursor-pointer">Terms</span> and{' '}
                <span className="underline hover:text-zinc-300 cursor-pointer">Privacy Policy</span>.
              </p>
            </>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════
          DESKTOP  (≥ lg)  — animated split layout
          ═══════════════════════════════════════════════════ */}
      <div className={cn('auth-anim-page hidden lg:block', active && 'active')}>
        {/* Animated background shapes */}
        <div className="auth-anim-shape" />
        <div className="auth-anim-shape2" />

        {/* Logo — top-left, always visible */}
        <div className="absolute top-8 left-8 z-20">
          <Logo size={28} />
        </div>

        {/* Back link — top-right */}
        <Link
          href="/"
          className="absolute top-8 right-8 z-20 text-zinc-500 hover:text-zinc-200 inline-flex items-center gap-1.5 text-[12.5px] transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>

        {/* ─── LOGIN FORM — left half ─── */}
        <div className="auth-anim-form login-form">
          <div className="w-full max-w-[340px]">
            <h1 className="auth-anim-el text-[30px] font-semibold tracking-tight text-white mb-7" style={el(21, 0)}>
              Sign in
            </h1>

            <form onSubmit={loginSubmit(onLogin)} className="flex flex-col gap-5">
              {/* Email */}
              <div className="auth-anim-el" style={el(22, 1)}>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11.5px] text-zinc-400 font-medium">Email</span>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type="email" placeholder="you@company.com" autoComplete="email"
                      className={inputBase(!!loginErrors.email)}
                      {...loginReg('email')}
                    />
                    {loginErrors.email && <AlertCircle className="absolute right-3 h-3.5 w-3.5 text-rose-400" />}
                  </div>
                  {loginErrors.email && <p className="text-[11.5px] text-rose-400">{loginErrors.email.message}</p>}
                </label>
              </div>

              {/* Password */}
              <div className="auth-anim-el" style={el(23, 2)}>
                <label className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] text-zinc-400 font-medium">Password</span>
                    <span className="text-[11.5px] text-brand-400 hover:text-brand-300 cursor-pointer transition">Forgot?</span>
                  </div>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type={showLoginPw ? 'text' : 'password'} placeholder="••••••••" autoComplete="current-password"
                      className={inputBase(!!loginErrors.password, true)}
                      {...loginReg('password')}
                    />
                    <button type="button" onClick={() => setShowLoginPw(!showLoginPw)} className="absolute right-3 p-1 text-zinc-500 hover:text-zinc-200 transition">
                      {showLoginPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {loginErrors.password && <p className="text-[11.5px] text-rose-400">{loginErrors.password.message}</p>}
                </label>
              </div>

              {/* Submit */}
              <div className="auth-anim-el" style={el(24, 3)}>
                <button type="submit" disabled={loginLoading} className={submitBtn}>
                  {loginLoading
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</>
                    : <>Sign in to ProSEOr <ArrowRight className="h-4 w-4" /></>}
                </button>
              </div>

              {/* Switch link */}
              <p className="auth-anim-el text-center text-[13px] text-zinc-500" style={el(25, 4)}>
                Don&apos;t have an account?{' '}
                <button type="button" onClick={() => setMode('signup')} className="text-brand-400 hover:text-brand-300 font-medium transition">
                  Sign up free
                </button>
              </p>
            </form>
          </div>
        </div>

        {/* ─── LOGIN INFO — right half ─── */}
        <div className="auth-anim-info login-info">
          <p className="auth-anim-el text-[11px] uppercase tracking-[0.2em] text-brand-300 mb-3" style={el(20, 0)}>
            Claude-powered SEO
          </p>
          <h2 className="auth-anim-el text-[38px] font-semibold tracking-tight leading-[1.15] text-white mb-4" style={el(21, 1)}>
            Welcome back.<br />Let&apos;s find what&apos;s broken.
          </h2>
          <p className="auth-anim-el text-[14.5px] text-white/80 leading-relaxed max-w-[300px]" style={el(22, 2)}>
            Your analyses, saved history and trend lines are one click away.
          </p>
          <blockquote
            className="auth-anim-el mt-10 text-[13px] text-white/70 border-r-2 border-white/30 pr-4 italic max-w-[300px] text-right"
            style={el(23, 3)}
          >
            &ldquo;Replaced three SEO tools with ProSEOr in a week. The rewrites alone pay for it.&rdquo;
            <div className="mt-1.5 not-italic text-[12px] text-white/50">— Ana M., Head of Content</div>
          </blockquote>
        </div>

        {/* ─── REGISTER FORM — right half ─── */}
        <div className="auth-anim-form register-form">
          <div className="w-full max-w-[340px]">
            <h1 className="auth-anim-el text-[30px] font-semibold tracking-tight text-white mb-7" style={el(0, undefined, 17)}>
              Create account
            </h1>

            <form onSubmit={signupSubmit(onSignup)} className="flex flex-col gap-5">
              {/* Email */}
              <div className="auth-anim-el" style={el(1, undefined, 18)}>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11.5px] text-zinc-400 font-medium">Email</span>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type="email" placeholder="you@company.com" autoComplete="email"
                      className={inputBase(!!signupErrors.email)}
                      {...signupReg('email')}
                    />
                    {signupErrors.email && <AlertCircle className="absolute right-3 h-3.5 w-3.5 text-rose-400" />}
                  </div>
                  {signupErrors.email && <p className="text-[11.5px] text-rose-400">{signupErrors.email.message}</p>}
                </label>
              </div>

              {/* Password */}
              <div className="auth-anim-el" style={el(2, undefined, 19)}>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11.5px] text-zinc-400 font-medium">Password</span>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 h-3.5 w-3.5 text-zinc-500 pointer-events-none" />
                    <input
                      type={showSignupPw ? 'text' : 'password'} placeholder="At least 8 characters" autoComplete="new-password"
                      className={inputBase(!!signupErrors.password, true)}
                      {...signupReg('password', { onChange: (e) => setSignupPw(e.target.value) })}
                    />
                    <button type="button" onClick={() => setShowSignupPw(!showSignupPw)} className="absolute right-3 p-1 text-zinc-500 hover:text-zinc-200 transition">
                      {showSignupPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <PwStrength />
                  {signupErrors.password && <p className="text-[11.5px] text-rose-400">{signupErrors.password.message}</p>}
                </label>
              </div>

              {/* Submit */}
              <div className="auth-anim-el" style={el(3, undefined, 20)}>
                <button type="submit" disabled={signupLoading} className={submitBtn}>
                  {signupLoading
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
                    : <>Create free account <ArrowRight className="h-4 w-4" /></>}
                </button>
              </div>

              {/* Switch link */}
              <p className="auth-anim-el text-center text-[13px] text-zinc-500" style={el(4, undefined, 21)}>
                Already have an account?{' '}
                <button type="button" onClick={() => setMode('login')} className="text-brand-400 hover:text-brand-300 font-medium transition">
                  Sign in
                </button>
              </p>
            </form>
          </div>
        </div>

        {/* ─── REGISTER INFO — left half ─── */}
        <div className="auth-anim-info register-info">
          <p className="auth-anim-el text-[11px] uppercase tracking-[0.2em] text-brand-300 mb-3" style={el(0, undefined, 17)}>
            Free to start
          </p>
          <h2 className="auth-anim-el text-[38px] font-semibold tracking-tight leading-[1.15] text-white mb-4" style={el(1, undefined, 18)}>
            The SEO co-pilot<br />devs love.
          </h2>
          <p className="auth-anim-el text-[14.5px] text-white/80 leading-relaxed max-w-[300px]" style={el(2, undefined, 19)}>
            Paste a URL. Get a 0–100 score, every issue found, and production-ready rewrites.
          </p>
          <div className="auth-anim-el mt-6 flex flex-col gap-2.5" style={el(3, undefined, 20)}>
            {['Free to start — no credit card', 'Instant results in ~30 seconds', 'Full history + score tracking'].map((b) => (
              <div key={b} className="flex items-center gap-2.5 text-[13px] text-white">
                <span className="h-5 w-5 rounded-full bg-white/15 border border-white/30 inline-flex items-center justify-center shrink-0">
                  <Check className="h-2.5 w-2.5 text-white" />
                </span>
                {b}
              </div>
            ))}
          </div>
          <blockquote className="auth-anim-el mt-8 text-[13px] text-white/70 border-l-2 border-white/30 pl-4 italic max-w-[300px]" style={el(4, undefined, 21)}>
            &ldquo;Replaced three SEO tools with ProSEOr in a week. The rewrites alone pay for it.&rdquo;
            <div className="mt-1.5 not-italic text-[12px] text-white/50">— Ana M., Head of Content</div>
          </blockquote>
        </div>
      </div>
    </>
  );
}
