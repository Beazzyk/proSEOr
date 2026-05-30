import type { SanitizedPage } from '../scraper/types';
import type {
  Industry,
  VerticalEntities,
  RealEstateEntities,
  HospitalityEntities,
  LocalServiceEntities,
  EcommerceEntities,
} from './types';

export const KNOWN_CITIES = [
  'Warszawa',
  'Kraków',
  'Gdańsk',
  'Wrocław',
  'Poznań',
  'Łódź',
  'Lublin',
  'Katowice',
  'Bydgoszcz',
  'Szczecin',
  'Białystok',
  'Gdynia',
  'Częstochowa',
  'Rzeszów',
  'Sosnowiec',
];

export const KNOWN_DISTRICTS = [
  // Warsaw districts
  'Mokotów',
  'Śródmieście',
  'Wola',
  'Praga',
  'Żoliborz',
  'Ursynów',
  'Bemowo',
  'Bielany',
  'Ochota',
  'Targówek',
  'Wilanów',
  'Włochy',
  'Ursus',
  'Rembertów',
  // Kraków districts
  'Kazimierz',
  'Nowa Huta',
  'Podgórze',
  'Krowodrza',
];

export const KNOWN_SERVICE_TYPES = [
  'restauracja',
  'hotel',
  'dentysta',
  'fryzjer',
  'prawnik',
  'mechanik',
  'apteka',
  'sklep',
  'salon',
  'gabinet',
  'klinika',
  'szkoła',
];

function extractCityFromText(text: string): string | undefined {
  const pattern = new RegExp(`\\b(${KNOWN_CITIES.join('|')})\\b`);
  const match = pattern.exec(text);
  return match?.[1];
}

function extractDistrictFromText(text: string): string | undefined {
  const escapedDistricts = KNOWN_DISTRICTS.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`\\b(${escapedDistricts.join('|')})\\b`);
  const match = pattern.exec(text);
  return match?.[1];
}

function extractRealEstateEntities(text: string, url: string): RealEstateEntities {
  const result: RealEstateEntities = {};

  // Extract rooms — "3 pokoje" or "3 rooms"
  const roomsMatch = /(\d+)\s*pokoje?[,\s]/i.exec(text) ?? /(\d+)\s*room/i.exec(text);
  if (roomsMatch?.[1]) result.rooms = parseInt(roomsMatch[1], 10);

  // Extract square meters — "78m²" or "78m2"
  const sqmMatch = /(\d+)\s*m[²2]/i.exec(text);
  if (sqmMatch?.[1]) result.sqm = parseInt(sqmMatch[1], 10);

  // Extract city from dictionary
  const city = extractCityFromText(text);
  if (city) result.city = city;

  // Extract district from dictionary
  const district = extractDistrictFromText(text);
  if (district) result.district = district;

  // Extract property type from text
  const propertyTypeMatch = /(?:apartament|mieszkanie|dom|willa|kamienica)/i.exec(text);
  if (propertyTypeMatch?.[0]) {
    result.propertyType = propertyTypeMatch[0].charAt(0).toUpperCase() + propertyTypeMatch[0].slice(1).toLowerCase();
  }

  // Try URL for city/district if not found in text
  if (!result.city) {
    const urlDecoded = decodeURIComponent(url).toLowerCase();
    const cityFromUrl = extractCityFromText(url);
    if (cityFromUrl) result.city = cityFromUrl;
    else {
      // Try case-insensitive match against decoded url
      for (const city of KNOWN_CITIES) {
        if (urlDecoded.includes(city.toLowerCase())) {
          result.city = city;
          break;
        }
      }
    }
  }

  return result;
}

function extractHospitalityEntities(text: string): HospitalityEntities {
  const result: HospitalityEntities = {};

  const city = extractCityFromText(text);
  if (city) result.city = city;

  // Extract star rating — "4 gwiazdki" or "4 stars"
  const starMatch = /(\d)\s*(?:gwiazdk|star)/i.exec(text);
  if (starMatch?.[1]) result.starRating = parseInt(starMatch[1], 10);

  return result;
}

function extractLocalServiceEntities(text: string): LocalServiceEntities {
  const result: LocalServiceEntities = {};

  // Extract service type from known dictionary
  const textLower = text.toLowerCase();
  for (const serviceType of KNOWN_SERVICE_TYPES) {
    if (textLower.includes(serviceType)) {
      result.serviceType = serviceType.charAt(0).toUpperCase() + serviceType.slice(1);
      break;
    }
  }

  const city = extractCityFromText(text);
  if (city) result.city = city;

  const district = extractDistrictFromText(text);
  if (district) result.district = district;

  return result;
}

function extractEcommerceEntities(text: string, structuredDataTypes: string[]): EcommerceEntities {
  const result: EcommerceEntities = {};

  // Product name from the combined text (first ~80 chars of title area)
  const titlePart = text.slice(0, 120).trim();
  if (titlePart) result.productName = titlePart;

  // Extract price — Polish/Euro/USD currency patterns
  const priceMatch = /(\d+[\s.,]\d*)\s*(?:zł|PLN|EUR|USD)/i.exec(text) ?? /(\d+)\s*(?:zł|PLN|EUR|USD)/i.exec(text);
  if (priceMatch?.[0]) result.price = priceMatch[0].trim();

  return result;
}

export function extractEntities(page: SanitizedPage, industry: Industry): VerticalEntities {
  const text = `${page.title ?? ''} ${page.h1 ?? ''} ${(page.h2s ?? []).join(' ')} ${(page.bodyText ?? '').slice(0, 2000)}`;

  switch (industry) {
    case 'real_estate':
      return extractRealEstateEntities(text, page.url);
    case 'hospitality':
      return extractHospitalityEntities(text);
    case 'local_service':
      return extractLocalServiceEntities(text);
    case 'ecommerce':
      return extractEcommerceEntities(text, page.structuredDataTypes);
    default:
      return {};
  }
}
