import type { IndustryPlaybook } from '../types';

export const RealEstatePlaybook: IndustryPlaybook = {
  industry: 'real_estate',
  subtypes: ['apartment_listing', 'house_listing', 'commercial', 'land'],
  signals: {
    required: ['city', 'district', 'propertyType'],
    optional: ['rooms', 'sqm', 'floor', 'priceRange'],
  },
  keywordPatterns: [
    '{property_type} {district} {city}',
    '{property_type} {rooms} pokoje {district}',
    '{property_type} {sqm}m² {city}',
    'wynajem {property_type} {district}',
    'sprzedaż {property_type} {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Location & Transport',
    'Property Details',
    'Neighborhood & Infrastructure',
    'Price & Contact',
  ],
  faqTemplates: [
    'Jak kupić {property_type} w {district}?',
    'Ile kosztuje {property_type} w {city}?',
    'Jaka jest cena za m² w {district}?',
    'Które dzielnice {city} są najlepsze do zamieszkania?',
  ],
};
