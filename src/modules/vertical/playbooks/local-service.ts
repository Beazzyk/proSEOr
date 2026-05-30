import type { IndustryPlaybook } from '../types';

export const LocalServicePlaybook: IndustryPlaybook = {
  industry: 'local_service',
  subtypes: [
    'restaurant',
    'dentist',
    'hair_salon',
    'lawyer',
    'mechanic',
    'pharmacy',
    'clinic',
    'school',
  ],
  signals: {
    required: ['serviceType', 'city'],
    optional: ['district', 'specializations'],
  },
  keywordPatterns: [
    '{serviceType} {city}',
    '{serviceType} {district} {city}',
    'dobry {serviceType} {city}',
    '{serviceType} opinie {city}',
    '{serviceType} cennik {city}',
  ],
  localSeoRequired: true,
  contentSections: [
    'Services Offered',
    'Location & Opening Hours',
    'Team & Qualifications',
    'Pricing',
    'Contact & Booking',
  ],
  faqTemplates: [
    'Gdzie znaleźć dobrego {serviceType} w {city}?',
    'Jakie usługi oferuje {serviceType} w {city}?',
    'Ile kosztuje {serviceType} w {city}?',
    'Czy {serviceType} w {city} przyjmuje bez rejestracji?',
  ],
};
