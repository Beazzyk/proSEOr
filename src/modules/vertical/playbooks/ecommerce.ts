import type { IndustryPlaybook } from '../types';

export const EcommercePlaybook: IndustryPlaybook = {
  industry: 'ecommerce',
  subtypes: ['product_page', 'category_page', 'brand_page'],
  signals: {
    required: ['productName'],
    optional: ['category', 'brand', 'price', 'sku'],
  },
  keywordPatterns: [
    '{productName} cena',
    '{productName} opinie',
    'kup {productName}',
    '{brand} {productName}',
    '{productName} sklep internetowy',
  ],
  localSeoRequired: false,
  contentSections: [
    'Product Description',
    'Specifications & Features',
    'Pricing & Availability',
    'Customer Reviews',
    'Related Products',
  ],
  faqTemplates: [
    'Gdzie kupić {productName}?',
    'Ile kosztuje {productName}?',
    'Jakie są opinie o {productName}?',
    'Czy {productName} jest dostępny w {city}?',
  ],
};
