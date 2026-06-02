import type { IndustryPlaybook } from '../types';

export const SaasPlaybook: IndustryPlaybook = {
  industry: 'saas',
  subtypes: ['productivity', 'crm', 'analytics', 'hr', 'devtools', 'marketing'],
  signals: {
    required: ['productName', 'pricingModel'],
    optional: ['integrationCount', 'targetAudience'],
  },
  keywordPatterns: [
    '{productName} pricing',
    '{productName} vs {competitor}',
    '{productName} free trial',
    '{productName} integrations',
    'best {category} software',
    '{productName} for {targetAudience}',
  ],
  localSeoRequired: false, // SaaS products are not location-bound
  contentSections: [
    'Features and capabilities',
    'Pricing plans',
    'Integrations',
    'Customer case studies',
    'FAQ and support',
  ],
  faqTemplates: [
    'How much does {productName} cost?',
    'Does {productName} offer a free trial?',
    'What integrations does {productName} support?',
    'How does {productName} compare to {competitor}?',
    'Is {productName} suitable for {targetAudience}?',
    'What is the onboarding process for {productName}?',
    'Does {productName} offer enterprise pricing?',
    'How secure is {productName}?',
  ],
  benchmarks: {
    avgWordCount: 2000,
    avgFaqCount: 8,
    avgH2Count: 7,
    localSeoRequired: false,
  },
};
