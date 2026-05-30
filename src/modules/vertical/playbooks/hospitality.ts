import type { IndustryPlaybook } from '../types';

export const HospitalityPlaybook: IndustryPlaybook = {
  industry: 'hospitality',
  subtypes: ['hotel', 'resort', 'bed_and_breakfast', 'vacation_rental', 'hostel'],
  signals: {
    required: ['city'],
    optional: ['starRating', 'amenities', 'nearbyAttractions'],
  },
  keywordPatterns: [
    'hotel {city} centrum',
    'nocleg {city}',
    'hotel {starRating} gwiazdki {city}',
    'tanie noclegi {city}',
    'pensjonat {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Location & Accessibility',
    'Room Types & Amenities',
    'Nearby Attractions',
    'Pricing & Availability',
  ],
  faqTemplates: [
    'Jak zarezerwować pokój w hotelu w {city}?',
    'Jakie są najlepsze hotele w {city}?',
    'Ile kosztuje nocleg w {city}?',
    'Czy hotel posiada parking w {city}?',
  ],
};
