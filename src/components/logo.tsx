import { cn } from '@/lib/utils';

interface LogoProps {
  size?: number;
  showWord?: boolean;
  className?: string;
}

export function Logo({ size = 28, showWord = true, className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span
        className="relative inline-flex items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 shadow-[0_4px_16px_-2px_rgba(16,185,129,.45)] shrink-0"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 24 24"
          width={size * 0.62}
          height={size * 0.62}
          fill="none"
          stroke="#0a0f0d"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 18 L10 12 L14 16 L20 6" />
          <circle cx="20" cy="6" r="1.4" fill="#0a0f0d" />
        </svg>
      </span>
      {showWord && (
        <span
          className="font-semibold tracking-tight text-zinc-100"
          style={{ fontSize: size * 0.56 }}
        >
          pro<span className="text-brand-400">SEO</span>r
        </span>
      )}
    </span>
  );
}
