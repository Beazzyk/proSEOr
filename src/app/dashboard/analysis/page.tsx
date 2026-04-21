import { AnalyzeForm } from '@/components/analyze-form';

export default function AnalysisPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Analyze a Page</h1>
        <p className="mt-2 text-muted-foreground">
          Enter any public URL to get an AI-powered SEO analysis with optimization recommendations.
        </p>
      </div>
      <AnalyzeForm />
    </div>
  );
}
