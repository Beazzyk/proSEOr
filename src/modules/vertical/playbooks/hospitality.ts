import type { IndustryPlaybook } from '../types';

export const HospitalityPlaybook: IndustryPlaybook = {
  industry: 'hospitality',
  subtypes: ['hotel', 'resort', 'vacation_rental', 'bed_and_breakfast', 'hostel'],
  signals: {
    required: ['city', 'location'],
    optional: ['starRating', 'amenities', 'nearbyAttractions'],
  },
  keywordPatterns: [
    'hotel {city}',
    'nocleg {city}',
    'hotel {city} centrum',
    '{starRating} gwiazdkowy hotel {city}',
    'tanie noclegi {city}',
    'hotel {city} blisko {nearbyAttractions}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Lokalizacja i okolica',
    'Rodzaje pokoi i udogodnienia',
    'Cennik i dostępność',
    'Pobliskie atrakcje',
    'Zameldowanie i wymeldowanie',
  ],
  faqTemplates: [
    'Gdzie jest najlepszy hotel w {city}?',
    'Ile kosztuje nocleg w {city}?',
    'Jak zarezerwować pokój w hotelu?',
    'Co warto zobaczyć w okolicach hotelu?',
    'Czy hotel oferuje parking?',
  ],
};
