'use client';

import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
  iconOnly?: boolean;
}

export function ThemeToggle({ className, iconOnly = false }: ThemeToggleProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const stored = (localStorage.getItem('pr_theme') as 'light' | 'dark' | null) ?? 'light';
    setTheme(stored);
  }, []);

  function toggle() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('pr_theme', next);
    document.documentElement.classList.toggle('light', next === 'light');
  }

  const isLight = theme === 'light';

  return (
    <button
      onClick={toggle}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border transition',
        iconOnly
          ? 'h-8 w-8 justify-center border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400 hover:text-zinc-100'
          : 'h-8 px-3 border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400 hover:text-zinc-100 text-[12.5px] font-medium',
        className,
      )}
    >
      {isLight
        ? <Moon className="h-3.5 w-3.5 shrink-0" />
        : <Sun  className="h-3.5 w-3.5 shrink-0" />}
      {!iconOnly && (isLight ? 'Dark' : 'Light')}
    </button>
  );
}
