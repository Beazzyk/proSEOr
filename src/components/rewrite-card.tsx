'use client';

import { useState } from 'react';
import { Copy, Check, Sparkles, Lightbulb, Heading, Text, Hash, FileWarning } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RewriteCardProps {
  label: string;
  original: string;
  rewrite: string;
  reasoning: string;
  index?: number;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      onClick={handleCopy}
      className={cn(
        'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-[12px] font-medium transition border',
        copied
          ? 'bg-brand-500/15 text-brand-300 border-brand-500/30'
          : 'bg-white/[0.03] hover:bg-white/[0.07] text-zinc-300 border-white/[0.07] hover:border-white/[0.12]',
      )}
    >
      {copied ? <><Check className="h-3 w-3" /> Copied!</> : <><Copy className="h-3 w-3" /> Copy</>}
    </button>
  );
}

export function RewriteCard({ label, original, rewrite, reasoning, index = 0 }: RewriteCardProps) {
  const LabelIcon = label === 'Title Tag' ? Heading : label === 'Meta Description' ? Text : Hash;
  const isEmpty = !original || original === '(empty)';

  return (
    <div className="animate-slide-up" style={{ animationDelay: `${index * 120}ms` }}>
      <div className="flex items-center gap-2 mb-3">
        <div className="h-7 w-7 rounded-md bg-brand-500/10 border border-brand-500/20 inline-flex items-center justify-center shrink-0">
          <LabelIcon className="h-3.5 w-3.5 text-brand-300" />
        </div>
        <div className="text-[14px] font-semibold text-zinc-100">{label}</div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border bg-brand-500/10 text-brand-300 border-brand-500/20">
            <Sparkles className="h-2.5 w-2.5" /> AI rewrite
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Original */}
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-4">
          <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-zinc-500 mb-2">
            <FileWarning className="h-2.5 w-2.5" />
            Current
          </div>
          <div className={cn('text-[13.5px] leading-relaxed', isEmpty ? 'text-zinc-600 italic' : 'text-zinc-400 line-through decoration-zinc-700')}>
            {original || '(not set)'}
          </div>
          <div className="mt-3 text-[11px] font-mono text-zinc-600">
            {isEmpty ? 'missing' : `${original.length} chars`}
          </div>
        </div>

        {/* AI Rewrite */}
        <div className="relative rounded-lg border border-brand-500/30 bg-gradient-to-br from-brand-500/[0.06] to-transparent p-4 overflow-hidden">
          <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-brand-500/10 blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between mb-2 relative">
            <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-brand-300">
              <Sparkles className="h-2.5 w-2.5" />
              AI optimized
            </div>
            <CopyButton text={rewrite} />
          </div>
          <div className="text-[13.5px] leading-relaxed text-zinc-100 font-medium relative">{rewrite}</div>
          <div className="mt-3 text-[11px] font-mono text-brand-300/80 relative">{rewrite.length} chars</div>
        </div>
      </div>

      {/* Reasoning */}
      <div className="mt-3 rounded-lg border border-white/[0.05] bg-white/[0.01] px-4 py-3 flex gap-3">
        <Lightbulb className="h-3.5 w-3.5 text-amber-300 mt-0.5 shrink-0" />
        <div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-zinc-500 mb-1">Why Claude wrote this</div>
          <div className="text-[12.5px] text-zinc-400 leading-relaxed italic">{reasoning}</div>
        </div>
      </div>
    </div>
  );
}
