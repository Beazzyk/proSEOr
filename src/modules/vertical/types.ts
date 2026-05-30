export type Industry =
  | 'real_estate'
  | 'hospitality'
  | 'local_service'
  | 'ecommerce'
  | 'healthcare' // stub — no playbook in Phase 6
  | 'education' // stub — no playbook in Phase 6
  | 'saas' // stub — no playbook in Phase 6
  | 'finance' // stub — no playbook in Phase 6
  | 'unknown';

export type KeywordSource = 'gsc_direct' | 'gsc_semantic' | 'industry_pattern' | 'inferred';

export interface RealEstateEntities {
  city?: string;
  district?: string;
  propertyType?: string;
  rooms?: number;
  sqm?: number;
  floor?: number;
  priceRange?: string;
}

export interface HospitalityEntities {
  city?: string;
  location?: string;
  starRating?: number;
  amenities?: string[];
  nearbyAttractions?: string[];
}

export interface LocalServiceEntities {
  serviceType?: string;
  city?: string;
  district?: string;
  specializations?: string[];
}

export interface EcommerceEntities {
  productName?: string;
  category?: string;
  brand?: string;
  price?: string;
  sku?: string;
}

export type VerticalEntities =
  | RealEstateEntities
  | HospitalityEntities
  | LocalServiceEntities
  | EcommerceEntities
  | Record<string, never>;

export interface IndustryResult {
  industry: Industry;
  subtype?: string;
  /** Confidence score on 0–1 scale (NOT 0–100) */
  confidence: number;
  detectedEntities: VerticalEntities;
  location?: {
    city?: string;
    district?: string;
    country?: string;
  };
}

export interface IndustryPlaybook {
  industry: Industry;
  subtypes: string[];
  signals: {
    required: string[];
    optional: string[];
  };
  keywordPatterns: string[];
  localSeoRequired: boolean;
  contentSections: string[];
  faqTemplates: string[];
}
