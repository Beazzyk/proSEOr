import type { IndustryPlaybook } from '../types';

export const HealthcarePlaybook: IndustryPlaybook = {
  industry: 'healthcare',
  subtypes: ['clinic', 'dental', 'specialist', 'hospital', 'pharmacy'],
  signals: {
    required: ['city', 'specialization'],
    optional: ['district', 'doctorName', 'clinicName', 'certifications'],
  },
  keywordPatterns: [
    '{specialization} {city}',
    'klinika {specialization} {city}',
    'lekarz {specialization} {district} {city}',
    'gabinet {specialization} {city}',
    '{specialization} prywatny {city}',
    '{specialization} opinie {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Specjalizacje i zakres usług',
    'Zespół specjalistów',
    'Lokalizacja i godziny przyjęć',
    'Certyfikaty i akredytacje',
    'Opinie pacjentów',
  ],
  faqTemplates: [
    'Gdzie znaleźć dobrego {specialization} w {city}?',
    'Ile kosztuje wizyta u {specialization} prywatnie?',
    'Czy przyjmujecie pacjentów bez skierowania?',
    'Jak umówić wizytę w klinice {clinicName}?',
    'Czy lekarz przyjmuje na NFZ?',
  ],
  benchmarks: {
    avgWordCount: 1400,
    avgFaqCount: 6,
    avgH2Count: 5,
    localSeoRequired: 'district + city',
  },
};
