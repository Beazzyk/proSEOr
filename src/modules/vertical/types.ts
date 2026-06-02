export type Industry =
  | 'real_estate'
  | 'hospitality'
  | 'local_service'
  | 'ecommerce'
  | 'healthcare'
  | 'legal_service'
  | 'restaurant'
  | 'saas'
  | 'education'
  | 'finance'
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

export interface HealthcareEntities {
  city?: string;
  district?: string;
  specialization?: string;
  doctorName?: string;
  clinicName?: string;
  certifications?: string[];
}

export interface LegalServiceEntities {
  city?: string;
  district?: string;
  practiceArea?: string;
  firmName?: string;
  attorneyName?: string;
}

export interface RestaurantEntities {
  city?: string;
  district?: string;
  cuisineType?: string;
  restaurantName?: string;
  priceRange?: string;
  openingHours?: string;
}

export interface SaasEntities {
  productName?: string;
  pricingModel?: string;
  integrationCount?: number;
  targetAudience?: string;
}

export interface EducationEntities {
  city?: string;
  district?: string;
  subjectArea?: string;
  level?: string;
  accreditation?: string;
}

export interface FinanceEntities {
  city?: string;
  district?: string;
  serviceType?: string;
  licenseNumber?: string;
}

export type VerticalEntities =
  | RealEstateEntities
  | HospitalityEntities
  | LocalServiceEntities
  | EcommerceEntities
  | HealthcareEntities
  | LegalServiceEntities
  | RestaurantEntities
  | SaasEntities
  | EducationEntities
  | FinanceEntities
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
  benchmarks?: {
    avgWordCount: number;
    avgFaqCount: number;
    avgH2Count: number;
    localSeoRequired: string | false; // 'district + city' | 'city only' | false
  };
}
