'use client';

import { cn } from '@/lib/utils';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
}

function ringTone(score: number) {
  if (score >= 80) return { text: 'text-brand-400', glow: 'rgba(52,211,153,0.35)' };
  if (score >= 60) return { text: 'text-amber-400', glow: 'rgba(251,191,36,0.32)' };
  return { text: 'text-rose-400', glow: 'rgba(251,113,133,0.32)' };
}

export function ScoreRing({ score, size = 160, strokeWidth = 12, showLabel = true }: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, score)) / 100);
  const { text, glow } = ringTone(score);
  const numberSize = size * 0.30;
  const labelSize = Math.max(9, Math.min(11, size * 0.08));

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <span
        aria-hidden
        className="absolute rounded-full pointer-events-none"
        style={{
          width: size * 0.92,
          height: size * 0.92,
          background: `radial-gradient(circle, ${glow} 0%, rgba(0,0,0,0) 70%)`,
          filter: 'blur(6px)',
        }}
      />
      <svg width={size} height={size} className="-rotate-90 relative">
        <circle cx={size / 2} cy={size / 2} r={radius} strokeWidth={strokeWidth} stroke="currentColor" className="text-white/[0.06]" fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} strokeWidth={strokeWidth}
          stroke="currentColor" fill="none" strokeLinecap="round"
          className={cn(text, 'transition-all duration-[1400ms]')}
          style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-2">
        <div className={cn('font-mono font-semibold tabular-nums leading-none', text)} style={{ fontSize: numberSize }}>
          {score}
        </div>
        {showLabel && size >= 120 && (
          <div className="uppercase tracking-[0.18em] text-zinc-500 mt-2 text-center leading-tight" style={{ fontSize: labelSize }}>
            SEO score
          </div>
        )}
      </div>
    </div>
  );
}
