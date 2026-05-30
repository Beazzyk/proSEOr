import { Logo } from '@/components/logo';

interface AuthBrandPanelProps {
  headline: string;
  description: string;
  children?: React.ReactNode;
}

export function AuthBrandPanel({ headline, description, children }: AuthBrandPanelProps) {
  return (
    <div className="hidden lg:flex lg:col-span-2 relative overflow-hidden bg-zinc-950 border-r border-white/[0.06]">
      <div className="absolute inset-0 grid-bg opacity-60" />
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-brand-500/15 blur-[140px] rounded-full pointer-events-none" />
      <div className="relative w-full p-12 flex flex-col">
        <Logo size={30} />
        <div className="mt-auto">
          <div className="text-[11px] uppercase tracking-[0.2em] text-brand-400 mb-3">Claude-powered SEO</div>
          <h2 className="text-[32px] font-semibold tracking-tight leading-tight text-zinc-50 mb-4">
            {headline}
          </h2>
          <p className="text-[14.5px] text-zinc-400 leading-relaxed max-w-[420px]">
            {description}
          </p>
          {children}
          <blockquote className="mt-10 text-[13px] text-zinc-500 border-l-2 border-brand-500/40 pl-4 italic max-w-[420px]">
            &ldquo;Replaced three SEO tools with ProSEOr in a week. The rewrites alone pay for it.&rdquo;
            <div className="mt-2 not-italic text-[12px] text-zinc-600">— Ana M., Head of Content</div>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
