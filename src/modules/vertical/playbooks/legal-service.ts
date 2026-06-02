import type { IndustryPlaybook } from '../types';

export const LegalServicePlaybook: IndustryPlaybook = {
  industry: 'legal_service',
  subtypes: ['law_firm', 'solo_attorney', 'notary', 'legal_aid'],
  signals: {
    required: ['city', 'practiceArea'],
    optional: ['district', 'firmName', 'attorneyName'],
  },
  keywordPatterns: [
    'adwokat {practiceArea} {city}',
    'kancelaria {practiceArea} {city}',
    'prawnik {practiceArea} {district} {city}',
    'radca prawny {city}',
    '{practiceArea} prawnik {city}',
    'obsługa prawna {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Zakres praktyki prawniczej',
    'Profil kancelarii i doświadczenie',
    'Lokalizacja i kontakt',
    'Certyfikaty i przynależność do izby',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Ile kosztuje porada prawna w {city}?',
    'Jak znaleźć dobrego adwokata {practiceArea} w {city}?',
    'Czy kancelaria oferuje pierwszą bezpłatną konsultację?',
    'Jak długo trwa sprawa {practiceArea}?',
    'Czy radca prawny może reprezentować w sądzie?',
  ],
  benchmarks: {
    avgWordCount: 1200,
    avgFaqCount: 5,
    avgH2Count: 4,
    localSeoRequired: 'district + city',
  },
};
