'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, History, Plus, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-zinc-950/90 backdrop-blur-xl safe-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {/* History */}
        <Link
          href="/dashboard/history"
          className={cn(
            'flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition',
            pathname === '/dashboard/history' ? 'text-brand-400' : 'text-zinc-500 hover:text-zinc-200',
          )}
        >
          <History className="h-5 w-5" />
          <span className="text-[10px] font-medium">History</span>
        </Link>

        {/* Centre CTA */}
        <Link href="/dashboard/analysis" className="flex flex-col items-center gap-1 -mt-5">
          <span
            className="inline-flex items-center justify-center rounded-2xl bg-brand-500 hover:bg-brand-400 text-zinc-950 shadow-[0_4px_20px_-4px_rgba(16,185,129,.6)] transition"
            style={{ width: 52, height: 52 }}
          >
            <Plus className="h-6 w-6" />
          </span>
          <span className="text-[10px] font-medium text-zinc-500">New scan</span>
        </Link>

        {/* Analyze */}
        <Link
          href="/dashboard/analysis"
          className={cn(
            'flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition',
            pathname.startsWith('/dashboard/analysis') ? 'text-brand-400' : 'text-zinc-500 hover:text-zinc-200',
          )}
        >
          <Sparkles className="h-5 w-5" />
          <span className="text-[10px] font-medium">Analyze</span>
        </Link>

        {/* Settings */}
        <Link
          href="/dashboard/settings"
          className={cn(
            'flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition',
            pathname.startsWith('/dashboard/settings') ? 'text-brand-400' : 'text-zinc-500 hover:text-zinc-200',
          )}
        >
          <Settings className="h-5 w-5" />
          <span className="text-[10px] font-medium">Settings</span>
        </Link>
      </div>
    </nav>
  );
}

export function MobileTopBar({ email }: { email?: string }) {
  const initial = email?.[0]?.toUpperCase() ?? 'U';

  return (
    <header className="md:hidden sticky top-0 z-30 h-14 flex items-center justify-between px-4 border-b border-white/[0.06] bg-zinc-950/80 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <span className="text-[15px] font-semibold text-zinc-100 tracking-tight">
          pro<span className="text-brand-400">SEO</span>r
        </span>
      </div>
      <span className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-brand-500/80 to-brand-700 text-zinc-950 font-semibold h-8 w-8 text-[13px]">
        {initial}
      </span>
    </header>
  );
}
