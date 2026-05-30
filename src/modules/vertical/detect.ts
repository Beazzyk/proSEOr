import Anthropic from '@anthropic-ai/sdk';
import type { SanitizedPage } from '../scraper/types';
import type { AnalysisResult } from '../analyzer/types';
import type { Industry, IndustryResult, IndustryPlaybook } from './types';
import { extractEntities } from './entities';
import { RealEstatePlaybook } from './playbooks/real-estate';
import { HospitalityPlaybook } from './playbooks/hospitality';
import { LocalServicePlaybook } from './playbooks/local-service';
import { EcommercePlaybook } from './playbooks/ecommerce';

// NOTE: Do NOT import callClaude from '../ai/index' — creates a circular dependency.
// The Haiku client is instantiated locally.
const HAIKU_MODEL = 'claude-haiku-4-5-20251001';
const haikuClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Schema.org type normalization ──────────────────────────────────────────────

function normalizeSchemaType(raw: string): string {
  return raw.replace(/^https?:\/\/schema\.org\//, '');
}

// ── Industry signal types ──────────────────────────────────────────────────────

interface ClassifierSignal {
  industry: Industry;
  subtype?: string;
  confidence: number;
  method: string;
}

// ── Classifier data maps ───────────────────────────────────────────────────────

const SCHEMA_INDUSTRY_MAP: Record<string, Industry> = {
  // Real estate
  Apartment: 'real_estate',
  RealEstateListing: 'real_estate',
  House: 'real_estate',
  ApartmentComplex: 'real_estate',
  // Hospitality
  Hotel: 'hospitality',
  LodgingBusiness: 'hospitality',
  BedAndBreakfast: 'hospitality',
  Resort: 'hospitality',
  VacationRental: 'hospitality',
  // Local service
  Restaurant: 'local_service',
  LocalBusiness: 'local_service',
  MedicalBusiness: 'local_service',
  LegalService: 'local_service',
  HomeAndConstructionBusiness: 'local_service',
  HealthAndBeautyBusiness: 'local_service',
  AutoRepair: 'local_service',
  // Ecommerce
  Product: 'ecommerce',
  ProductGroup: 'ecommerce',
  Offer: 'ecommerce',
};

const URL_SLUG_PATTERNS: Array<{ pattern: RegExp; industry: Industry }> = [
  { pattern: /\/apartament|\/mieszkanie|\/dom-na-sprzedaz|\/nieruchomosc/, industry: 'real_estate' },
  { pattern: /\/hotel|\/nocleg|\/pensjonat/, industry: 'hospitality' },
  { pattern: /\/sklep|\/produkt|\/kategoria/, industry: 'ecommerce' },
];

const RE_KEYWORDS = ['apartament', 'mieszkanie', 'pokoje', 'nieruchomość', 'wynajem', 'sprzedaż', 'm²', 'metraż'];
const HOSPITALITY_KEYWORDS = ['hotel', 'nocleg', 'pokój', 'rezerwacja', 'nocować', 'agroturystyka', 'pension', 'hostel'];
const ECOMMERCE_KEYWORDS = ['kup teraz', 'dodaj do koszyka', 'cena', 'sklep', 'produkt', 'zamów', 'dostawa'];
const LOCAL_KEYWORDS = ['restauracja', 'usługi', 'gabinet', 'klinika', 'serwis', 'fryzjer', 'dentysta', 'prawnik'];

// ── Playbook map ───────────────────────────────────────────────────────────────

const PLAYBOOK_MAP: Partial<Record<Industry, IndustryPlaybook>> = {
  real_estate: RealEstatePlaybook,
  hospitality: HospitalityPlaybook,
  local_service: LocalServicePlaybook,
  ecommerce: EcommercePlaybook,
};

export function loadPlaybook(industry: Industry): IndustryPlaybook | null {
  return PLAYBOOK_MAP[industry] ?? null;
}

// ── Signal aggregation ─────────────────────────────────────────────────────────

function getBestSignal(signals: ClassifierSignal[]): ClassifierSignal | null {
  if (signals.length === 0) return null;

  // Build per-industry max confidence map
  const byIndustry = new Map<Industry, ClassifierSignal>();
  for (const signal of signals) {
    const existing = byIndustry.get(signal.industry);
    if (!existing || signal.confidence > existing.confidence) {
      byIndustry.set(signal.industry, signal);
    }
  }

  // Return signal with highest confidence across all industries
  let best: ClassifierSignal | null = null;
  for (const signal of byIndustry.values()) {
    if (!best || signal.confidence > best.confidence) {
      best = signal;
    }
  }
  return best;
}

// ── Individual signal classifiers ─────────────────────────────────────────────

function classifyBySchema(types: string[]): ClassifierSignal | null {
  const normalized = types.map(normalizeSchemaType);
  for (const t of normalized) {
    const industry = SCHEMA_INDUSTRY_MAP[t];
    if (industry) {
      return { industry, confidence: 0.95, method: 'schema_org' };
    }
  }
  return null;
}

function classifyByUrl(url: string): ClassifierSignal | null {
  const lower = url.toLowerCase();
  for (const { pattern, industry } of URL_SLUG_PATTERNS) {
    if (pattern.test(lower)) {
      return { industry, confidence: 0.90, method: 'url_slug' };
    }
  }
  return null;
}

function classifyByOgType(ogType: string): ClassifierSignal | null {
  const lower = ogType.toLowerCase();
  if (lower === 'product' || lower === 'product.item') {
    return { industry: 'ecommerce', confidence: 0.80, method: 'og_type' };
  }
  return null;
}

function classifyByHeuristics(title: string, h1: string, h2s: string[]): ClassifierSignal | null {
  const text = [title, h1, ...h2s].join(' ').toLowerCase();

  const KEYWORD_SETS: Array<{ keywords: string[]; industry: Industry }> = [
    { keywords: RE_KEYWORDS, industry: 'real_estate' },
    { keywords: HOSPITALITY_KEYWORDS, industry: 'hospitality' },
    { keywords: ECOMMERCE_KEYWORDS, industry: 'ecommerce' },
    { keywords: LOCAL_KEYWORDS, industry: 'local_service' },
  ];

  let bestSignal: ClassifierSignal | null = null;

  for (const { keywords, industry } of KEYWORD_SETS) {
    let matchCount = 0;
    for (const kw of keywords) {
      if (text.includes(kw.toLowerCase())) matchCount++;
    }

    if (matchCount >= 2) {
      const confidence = Math.min(0.60 + matchCount * 0.05, 0.85);
      if (!bestSignal || confidence > bestSignal.confidence) {
        bestSignal = { industry, confidence, method: 'keyword_heuristic' };
      }
    }
  }

  return bestSignal;
}

async function classifyByHaiku(page: SanitizedPage): Promise<ClassifierSignal | null> {
  try {
    const prompt = `Classify in one word: real_estate, hospitality, local_service, ecommerce, or unknown. Title: ${(page.title ?? '').slice(0, 100)} H1: ${(page.h1 ?? '').slice(0, 100)}`;

    const response = await haikuClient.messages.create({
      model: HAIKU_MODEL,
      max_tokens: 10,
      messages: [{ role: 'user', content: prompt }],
    });

    const textBlock = response.content.find((b) => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') return null;

    const raw = textBlock.text.trim().toLowerCase();
    const validIndustries: Industry[] = ['real_estate', 'hospitality', 'local_service', 'ecommerce', 'unknown'];

    for (const industry of validIndustries) {
      if (raw.includes(industry)) {
        if (industry === 'unknown') return null;
        return { industry, confidence: 0.70, method: 'haiku_fallback' };
      }
    }
    return null;
  } catch (err) {
    console.error('[vertical/detect] Claude Haiku classification failed:', err instanceof Error ? err.message : err);
    return null;
  }
}

// ── Main export ────────────────────────────────────────────────────────────────

export async function detectIndustry(
  page: SanitizedPage,
  _analysis?: AnalysisResult,
): Promise<IndustryResult> {
  try {
    const signals: ClassifierSignal[] = [];

    // Tier 1: Schema.org structured data (confidence 0.95)
    const schemaSignal = classifyBySchema(page.structuredDataTypes ?? []);
    if (schemaSignal) signals.push(schemaSignal);

    // Early exit after tier 1+2 if confidence >= 0.60
    const afterTier1 = getBestSignal(signals);
    if (afterTier1 && afterTier1.confidence >= 0.60) {
      return buildResult(afterTier1, page);
    }

    // Tier 2: URL slug patterns (confidence 0.90)
    const urlSignal = classifyByUrl(page.url ?? '');
    if (urlSignal) signals.push(urlSignal);

    const afterTier2 = getBestSignal(signals);
    if (afterTier2 && afterTier2.confidence >= 0.60) {
      return buildResult(afterTier2, page);
    }

    // Tier 3: OG type (confidence 0.80)
    const ogSignal = classifyByOgType(page.ogType ?? '');
    if (ogSignal) signals.push(ogSignal);

    // Tier 4: Keyword heuristics (confidence 0.60–0.85)
    const heuristicSignal = classifyByHeuristics(page.title ?? '', page.h1 ?? '', page.h2s ?? []);
    if (heuristicSignal) signals.push(heuristicSignal);

    const afterTier4 = getBestSignal(signals);
    if (afterTier4 && afterTier4.confidence >= 0.60) {
      return buildResult(afterTier4, page);
    }

    // Tier 5: Claude Haiku (only when no signal reaches 0.60)
    const haikuSignal = await classifyByHaiku(page);
    if (haikuSignal) signals.push(haikuSignal);

    const finalBest = getBestSignal(signals);
    if (!finalBest || finalBest.confidence < 0.60) {
      return {
        industry: 'unknown',
        confidence: 0,
        detectedEntities: {},
        location: undefined,
      };
    }

    return buildResult(finalBest, page);
  } catch (err) {
    console.error('[vertical/detect] detectIndustry failed unexpectedly:', err instanceof Error ? err.message : err);
    return {
      industry: 'unknown',
      confidence: 0,
      detectedEntities: {},
      location: undefined,
    };
  }
}

function buildResult(signal: ClassifierSignal, page: SanitizedPage): IndustryResult {
  const entities = extractEntities(page, signal.industry);

  // Extract location from detected entities
  let city: string | undefined;
  let district: string | undefined;

  if (entities && typeof entities === 'object') {
    const e = entities as Record<string, unknown>;
    if (typeof e['city'] === 'string') city = e['city'];
    if (typeof e['district'] === 'string') district = e['district'];
  }

  return {
    industry: signal.industry,
    subtype: signal.subtype,
    confidence: signal.confidence,
    detectedEntities: entities,
    location: (city !== undefined || district !== undefined)
      ? { city, district }
      : undefined,
  };
}
