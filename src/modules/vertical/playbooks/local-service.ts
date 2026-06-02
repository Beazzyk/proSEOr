import type { IndustryPlaybook } from '../types';

export const LocalServicePlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['dental', 'salon', 'medical', 'auto_repair', 'plumbing', 'cleaning'],
  signals: {
    required: ['serviceType', 'city'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    '{serviceType} {city}',
    '{serviceType} {district} {city}',
    'dobry {serviceType} {city}',
    '{serviceType} tanio {city}',
    '{serviceType} opinie {city}',
    '{serviceType} otwarte {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Zakres usług',
    'Lokalizacja i godziny otwarcia',
    'Cennik',
    'Zespół i kwalifikacje',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Gdzie znajdę dobrego {serviceType} w {city}?',
    'Ile kosztuje {serviceType} w {city}?',
    'Jakie godziny otwarcia ma {serviceType}?',
    'Czy {serviceType} przyjmuje bez umówienia?',
    'Jak dojechać do {serviceType} w {district}?',
  ],
  benchmarks: {
    avgWordCount: 1000,
    avgFaqCount: 5,
    avgH2Count: 4,
    localSeoRequired: 'district + city',
  },
};
