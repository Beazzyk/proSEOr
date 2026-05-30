import { AnalyzeForm } from '@/components/analyze-form';

export default function AnalysisPage() {
  return (
    <div className="relative min-h-screen flex items-start justify-center px-4 md:px-6 pt-10 md:pt-16 pb-24">
      <div className="absolute inset-0 grid-bg opacity-60 pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-brand-500/10 blur-[140px] rounded-full pointer-events-none" />
      <AnalyzeForm />
    </div>
  );
}
