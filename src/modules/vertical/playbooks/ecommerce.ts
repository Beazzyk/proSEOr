import type { IndustryPlaybook } from '../types';

export const EcommercePlaybook: IndustryPlaybook = {
  industry: 'ecommerce',
  subtypes: ['product_page', 'category_page', 'brand_page'],
  signals: {
    required: ['productName', 'category'],
    optional: ['brand', 'price', 'sku'],
  },
  keywordPatterns: [
    'kup {productName}',
    '{productName} cena',
    '{productName} opinie',
    '{brand} {productName}',
    '{productName} sklep online',
    'tani {productName}',
    '{productName} dostawa',
  ],
  localSeoRequired: false,
  contentSections: [
    'Opis produktu',
    'Specyfikacja i cechy',
    'Cena i dostępność',
    'Dostawa i zwroty',
    'Opinie klientów',
  ],
  faqTemplates: [
    'Ile kosztuje {productName}?',
    'Czy {productName} jest dostępny?',
    'Jaki jest czas dostawy {productName}?',
    'Jak zwrócić {productName}?',
    'Czy {productName} jest oryginalny?',
  ],
};
