import type { IndustryPlaybook } from '../types';

export const FinancePlaybook: IndustryPlaybook = {
  industry: 'finance',
  subtypes: ['credit_advisor', 'accounting', 'tax_advisor', 'insurance'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'licenseNumber'],
  },
  keywordPatterns: [
    '{serviceType} {city}',
    '{serviceType} {district} {city}',
    'doradca kredytowy {city}',
    'biuro rachunkowe {city}',
    '{serviceType} opinie {city}',
    '{serviceType} tanie {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Zakres usług finansowych',
    'Licencje KNF i certyfikaty zawodowe',
    'O nas — kwalifikacje i doświadczenie',
    'Lokalizacja i kontakt',
    'Opinie klientów',
    'Zastrzeżenia prawne',
  ],
  faqTemplates: [
    'Czym zajmuje się {serviceType} w {city}?',
    'Czy {serviceType} posiada licencję KNF?',
    'Ile kosztuje {serviceType} w {city}?',
    'Jak sprawdzić certyfikaty doradcy finansowego?',
    'Jakie dokumenty potrzebuję do {serviceType}?',
  ],
  benchmarks: {
    avgWordCount: 1400,
    avgFaqCount: 5,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
};
