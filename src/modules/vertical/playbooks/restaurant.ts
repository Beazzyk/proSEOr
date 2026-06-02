import type { IndustryPlaybook } from '../types';

export const RestaurantPlaybook: IndustryPlaybook = {
  industry: 'restaurant',
  subtypes: ['fine_dining', 'casual', 'fast_food', 'cafe', 'delivery'],
  signals: {
    required: ['city', 'cuisineType'],
    optional: ['district', 'restaurantName', 'priceRange', 'openingHours'],
  },
  keywordPatterns: [
    'restauracja {cuisineType} {city}',
    '{cuisineType} kuchnia {city}',
    'restauracja {district} {city}',
    'dobra restauracja {city}',
    'rezerwacja stolika {restaurantName}',
    'menu {cuisineType} {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Menu i dania',
    'Lokalizacja i godziny otwarcia',
    'Rezerwacja stolika',
    'Historia i atmosfera',
    'Opinie gości',
  ],
  faqTemplates: [
    'Gdzie jest najlepsza restauracja {cuisineType} w {city}?',
    'Czy można zarezerwować stolik online w {restaurantName}?',
    'Jakie są godziny otwarcia restauracji?',
    'Czy restauracja oferuje dania na wynos lub dostawę?',
    'Jaki jest przedział cenowy w {restaurantName}?',
  ],
  benchmarks: {
    avgWordCount: 800,
    avgFaqCount: 4,
    avgH2Count: 3,
    localSeoRequired: 'city only',
  },
};
