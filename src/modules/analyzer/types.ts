export type IssueSeverity = 'Critical' | 'Warning' | 'Info';

export interface Issue {
  id: string;
  severity: IssueSeverity;
  field: string;
  message: string;
}

export interface ExtractedElements {
  title: string;
  metaDescription: string;
  h1: string;
  h2s: string[];
  h3s: string[];
  wordCount: number;
}

export interface CategoryScores {
  title: number;
  metaDescription: number;
  headings: number;
  content: number;
  technical: number;
}

export interface AnalysisResult {
  url: string;
  score: number;
  categoryScores: CategoryScores;
  issues: Issue[];
  inferredKeyword: string;
  extractedElements: ExtractedElements;
  analyzedAt: Date;
}
