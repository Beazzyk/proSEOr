'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Sparkles, History, Plus, ChevronsLeft, ChevronsRight, LogOut, User, ChevronsUpDown, Settings } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { key: 'analysis',  label: 'Analyze',  href: '/dashboard/analysis',  icon: Sparkles },
  { key: 'history',   label: 'History',   href: '/dashboard/history',   icon: History },
  { key: 'settings',  label: 'Settings',  href: '/dashboard/settings',  icon: Settings },
];

interface SidebarProps {
  email?: string;
}

export function Sidebar({ email }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace('/login');
  }

  const initial = email?.[0]?.toUpperCase() ?? 'U';

  return (
    <aside className={cn(
      'hidden md:flex flex-col shrink-0 border-r border-white/[0.07] bg-zinc-950/40 backdrop-blur-sm transition-[width] duration-200',
      collapsed ? 'w-[72px]' : 'w-[248px]',
    )}>
      {/* Logo */}
      <div className="h-16 flex items-center px-5 border-b border-white/[0.06]">
        {collapsed ? <Logo size={28} showWord={false} /> : <Logo size={28} />}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto text-zinc-500 hover:text-zinc-200 p-1 rounded hover:bg-white/5 transition"
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav */}
      <div className="p-3 flex-1 flex flex-col gap-1">
        {!collapsed && (
          <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 px-3 pt-3 pb-2">
            Workspace
          </div>
        )}

        {NAV_ITEMS.map(({ key, label, href, icon: Icon }) => {
          const active = pathname === href
            || (key === 'analysis' && pathname.startsWith('/dashboard/analysis'))
            || (key === 'settings' && pathname.startsWith('/dashboard/settings'));
          return (
            <Link
              key={key}
              href={href}
              className={cn(
                'relative flex items-center gap-3 h-10 rounded-lg text-[13.5px] font-medium transition',
                collapsed ? 'justify-center px-0' : 'px-3',
                active
                  ? 'bg-white/[0.06] text-white'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]',
              )}
            >
              {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-brand-400" />}
              <Icon className="h-[17px] w-[17px] shrink-0" />
              {!collapsed && <span>{label}</span>}
            </Link>
          );
        })}

        <div className={cn('mt-3 mb-2 border-t border-white/[0.06]', collapsed && 'mx-2')} />

        <Link
          href="/dashboard/analysis"
          className={cn(
            'flex items-center gap-2.5 h-10 rounded-lg font-medium text-[13.5px] transition',
            collapsed ? 'justify-center' : 'px-3',
            'bg-brand-500/10 hover:bg-brand-500/15 text-brand-300 border border-brand-500/20',
          )}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <>
              <span>New analysis</span>
              <span className="ml-auto text-[10px] font-mono text-brand-400/70 border border-brand-500/20 rounded px-1.5 py-px">⌘N</span>
            </>
          )}
        </Link>
      </div>

      {/* Theme toggle */}
      <div className={cn('px-3 pb-2', collapsed && 'flex justify-center')}>
        <ThemeToggle
          iconOnly={collapsed}
          className={collapsed ? '' : 'w-full justify-start'}
        />
      </div>

      {/* User */}
      <div className="p-3 border-t border-white/[0.06]">
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className={cn(
              'w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/[0.04] transition',
              collapsed && 'justify-center',
            )}
          >
            <span className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-brand-500/80 to-brand-700 text-zinc-950 font-semibold shrink-0 h-[30px] w-[30px] text-[13px]">
              {initial}
            </span>
            {!collapsed && (
              <>
                <div className="flex-1 min-w-0 text-left">
                  <div className="text-[13px] font-medium text-zinc-100 truncate">{email ?? 'Account'}</div>
                </div>
                <ChevronsUpDown className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
              </>
            )}
          </button>

          {menuOpen && (
            <div className={cn(
              'absolute bottom-full mb-2 w-52 rounded-lg border border-white/10 bg-zinc-900 shadow-xl p-1.5 animate-fade-in z-50',
              collapsed ? 'left-full ml-2' : 'left-0',
            )}>
              <button className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] text-zinc-300 hover:bg-white/[0.06] hover:text-white transition text-left">
                <User className="h-3.5 w-3.5" />
                <span className="flex-1">Account settings</span>
              </button>
              <div className="border-t border-white/[0.06] my-1" />
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] text-rose-400 hover:bg-rose-500/10 transition text-left"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
