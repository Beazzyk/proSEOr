'use client';

import { useState } from 'react';
import { Sparkles, MessageSquare, FileText, RotateCcw, Loader2, Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { ContentGeneratorOutput } from '@/modules/content-generator/types';

interface Props {
  analysisId: string;
  initialGeneratedContent?: ContentGeneratorOutput;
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

export function ContentGeneratorPanel({ analysisId, initialGeneratedContent }: Props) {
  const [generatedContent, setGeneratedContent] = useState<ContentGeneratorOutput | null>(
    initialGeneratedContent ?? null,
  );
  const [isGenerating, setIsGenerating] = useState(false);

  async function handleGenerate() {
    setIsGenerating(true);
    try {
      const response = await fetch('/api/generate-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysisId }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error ?? 'Content generation failed. Please try again.');
        setIsGenerating(false);
        return;
      }
      setGeneratedContent(data.generatedContent);
      setIsGenerating(false);
    } catch {
      toast.error('Network error. Please check your connection.');
      setIsGenerating(false);
    }
  }

  if (generatedContent === null) {
    return (
      <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
          <div className="h-5 w-5 rounded bg-brand-500/15 border border-brand-500/20 inline-flex items-center justify-center shrink-0">
            <Sparkles className="h-3 w-3 text-brand-300" />
          </div>
          <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">
            Content Generator
          </div>
        </div>
        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          <p className="text-[13px] text-zinc-400 leading-relaxed">
            Generate an industry-aware FAQ section and content brief from your analysis.
          </p>
          <div>
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-[13px] font-medium bg-brand-500 hover:bg-brand-600 text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Content
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Card 1: FAQ Section */}
      <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
          <div className="h-5 w-5 rounded bg-brand-500/15 border border-brand-500/20 inline-flex items-center justify-center shrink-0">
            <MessageSquare className="h-3 w-3 text-brand-300" />
          </div>
          <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">
            FAQ Section
          </div>
        </div>
        <div className="p-5 flex flex-col gap-3">
          {generatedContent.faqItems.map((item, index) => (
            <div key={index}>
              {index > 0 && <div className="h-px bg-white/[0.05] mb-3" />}
              <div className="flex flex-col gap-1.5">
                <div className="text-[13px] font-semibold text-zinc-100">{item.question}</div>
                <div className="text-[13px] text-zinc-400 leading-relaxed">{item.answer}</div>
                <div className="flex justify-end">
                  <CopyButton text={item.answer} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Card 2: Content Brief */}
      <div className="rounded-xl border border-white/[0.07] bg-zinc-900/50 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/[0.05]">
          <div className="h-5 w-5 rounded bg-emerald-500/15 border border-emerald-500/20 inline-flex items-center justify-center shrink-0">
            <FileText className="h-3 w-3 text-emerald-300" />
          </div>
          <div className="text-[12px] font-semibold text-zinc-300 uppercase tracking-[0.12em]">
            Content Brief
          </div>
        </div>
        <div className="p-5 flex flex-col gap-4">
          {/* Proposed title */}
          <div className="flex flex-col gap-1.5">
            <div className="text-[10.5px] uppercase tracking-[0.13em] text-zinc-500">Proposed Title</div>
            <div className="flex items-start justify-between gap-3">
              <div className="text-[13px] text-zinc-300 leading-snug flex-1">
                {generatedContent.contentBrief.proposedTitle}
              </div>
              <CopyButton text={generatedContent.contentBrief.proposedTitle} />
            </div>
          </div>
          {/* Section divider */}
          <div className="h-px bg-white/[0.05]" />
          {/* Sections */}
          <div className="flex flex-col gap-3">
            <div className="text-[10.5px] uppercase tracking-[0.13em] text-zinc-500">Suggested Sections</div>
            {generatedContent.contentBrief.sections.map((section, index) => (
              <div key={index} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.07] text-[12px] font-mono text-zinc-300">
                    {section.heading}
                  </span>
                  <CopyButton text={section.heading} />
                </div>
                <div className="text-[12px] text-zinc-500 leading-relaxed">{section.purpose}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Regenerate button */}
      <div className="flex justify-end">
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-[12px] font-medium text-zinc-400 border border-white/[0.07] hover:bg-white/[0.04] transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Regenerating…
            </>
          ) : (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              Regenerate
            </>
          )}
        </button>
      </div>
    </div>
  );
}
