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

const DentalPlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['dental'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    'dentysta {city}',
    'stomatolog {district} {city}',
    'ortodonta {city}',
    'implant zębowy {city}',
    'wybielanie zębów {city}',
    'dentysta bez bólu {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Oferta stomatologiczna',
    'Certyfikaty i kwalifikacje dentysty',
    'Nowoczesny sprzęt i technologie',
    'Lokalizacja i godziny przyjęć',
    'Opinie pacjentów',
  ],
  faqTemplates: [
    'Czy dentysta {city} przyjmuje bez umówienia?',
    'Ile kosztuje leczenie kanałowe w {city}?',
    'Czy stomatolog w {city} stosuje znieczulenie?',
    'Jak umówić wizytę u dentysty w {district}?',
    'Czy dentysta {city} leczy dzieci?',
  ],
  benchmarks: {
    avgWordCount: 1100,
    avgFaqCount: 5,
    avgH2Count: 4,
    localSeoRequired: 'district + city',
  },
};

const SalonPlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['salon'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    'fryzjer {city}',
    'salon fryzjerski {district} {city}',
    'kosmetyczka {city}',
    'salon piękności {city} opinie',
    'manikur hybrydowy {city}',
    'fryzjer {city} tanio',
  ],
  localSeoRequired: true,
  contentSections: [
    'Usługi fryzjerskie i kosmetyczne',
    'Portfolio — zdjęcia przed i po',
    'Cennik usług',
    'Zespół stylistów',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Ile kosztuje strzyżenie u fryzjera w {city}?',
    'Czy salon oferuje koloryzację {city}?',
    'Jak umówić wizytę w salonie fryzjerskim {city}?',
    'Czy kosmetyczka w {city} wykonuje manikur hybrydowy?',
    'Jakie produkty używa salon {city}?',
  ],
  benchmarks: {
    avgWordCount: 900,
    avgFaqCount: 4,
    avgH2Count: 4,
    localSeoRequired: 'district + city',
  },
};

const PlumbingPlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: ['plumbing'],
  signals: {
    required: ['city', 'serviceType'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    'hydraulik {city}',
    'hydraulik awaryjny {city}',
    'hydraulik {district} {city}',
    'awaria wod-kan {city}',
    'kanalizacja {city} 24h',
    'hydraulik tanio {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Zakres usług hydraulicznych',
    'Szybki czas reakcji i dostępność 24/7',
    'Cennik usług',
    'Obszar działania',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Czy hydraulik {city} pracuje w weekendy?',
    'Ile kosztuje hydraulik w nagłych przypadkach w {city}?',
    'Jak szybko dotrze hydraulik w {city}?',
    'Czy hydraulik {city} oferuje bezpłatną wycenę?',
    'Jakie awarie naprawia hydraulik w {district}?',
  ],
  benchmarks: {
    avgWordCount: 900,
    avgFaqCount: 4,
    avgH2Count: 3,
    localSeoRequired: 'district + city',
  },
};

export const LOCAL_SERVICE_SUBTYPES: Record<string, IndustryPlaybook> = {
  dental: DentalPlaybook,
  salon: SalonPlaybook,
  plumbing: PlumbingPlaybook,
};
