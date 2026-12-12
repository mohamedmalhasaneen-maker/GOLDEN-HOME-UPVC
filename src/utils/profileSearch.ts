import { Addon, Profile } from '../types';

const ARABIC_DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

/**
 * Normalizes Arabic and English text for case-insensitive, whitespace-tolerant,
 * and Arabic-orthography-tolerant search matching.
 */
export function normalizeSearchText(input: string): string {
  if (!input) return '';
  let text = input
    .toString()
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

  // Replace Arabic-Indic digits with ASCII digits
  text = text.replace(/[٠-٩]/g, (d) => ARABIC_DIGIT_MAP[d] ?? d);

  // Remove Arabic diacritics and tatweel
  text = text.replace(/[\u064B-\u065F\u0670\u0640]/g, '');

  // Normalize common Arabic letters
  text = text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');

  return text;
}

function compactText(normalized: string): string {
  return normalized.replace(/[\s\-_()–—/]+/g, '');
}

const PROFILE_KEYWORDS: Record<string, string[]> = {
  newline: ['newline', 'new line', 'نيولاين', 'نيو لاين', 'مصري', 'اقتصادي', 'egyptian', 'economic'],
  premier: ['premier', 'بريمير', 'اوروبي', 'أوروبي', 'european', 'مصري'],
  craftline: ['craftline', 'craft line', 'كرافت لاين', 'كرافتلاين', 'تركي', 'turkish'],
  wintech: ['wintech', 'win tech', 'وينتك', 'وين تك', 'تركي', 'turkish'],
  proline: ['proline', 'pro line', 'برو لاين', 'برولاين', 'تركي', 'turkish'],
  kompen: ['kompen', 'كومبن', 'كومبين', 'تركي', 'turkish', 'فاخر', 'luxury'],
};

const ADDON_KEYWORDS: Record<string, string[]> = {
  pleated: ['pleated', 'سلك', 'بليسيه', 'حشرات', 'insect', 'screen'],
  blackout: ['blackout', 'black out', 'بلاك اوت', 'بلاكأوت', 'سلك', 'بليسيه'],
  doubleGlass: ['double glass', 'doubleglass', 'دبل جلاس', 'زجاج دبل'],
  colorGlass: ['color glass', 'colored double glass', 'دبل الوان', 'زجاج دبل الوان'],
  specialColor: ['special color', 'wood', 'grey', 'gray', 'black', 'خشبي', 'ارو', 'رمادي', 'اسود'],
  panda: ['panda', 'باندا', 'ضلفه على ضلفه'],
  pombe: ['pombe', 'بومبي'],
  dawr: ['dawr', 'دوران', 'arc', 'curve'],
  doubleHandle: ['double handle', 'اتنين مقبض', 'مقبض'],
  skewWindow1: ['skew', 'tilt', 'مفصلي قلاب', 'شبابيك'],
  skewWindow2: ['skew', 'tilt', 'مفصلي قلاب', 'شبابيك'],
  skewBalcony1: ['skew', 'tilt', 'مفصلي قلاب', 'بلكونات'],
  skewBalcony2: ['skew', 'tilt', 'مفصلي قلاب', 'بلكونات'],
  singleColorGlass: ['single color glass', 'سنجل', 'الوان خاصه'],
};

function matchesTarget(query: string, searchableFields: string[]): boolean {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return true;

  const compactQuery = compactText(normQuery);
  const queryTokens = normQuery.split(' ').filter(Boolean);

  const normalizedFields = searchableFields.map(normalizeSearchText);
  const combinedNorm = normalizedFields.join(' ');
  const combinedCompact = compactText(combinedNorm);

  if (combinedNorm.includes(normQuery)) return true;
  if (compactQuery && combinedCompact.includes(compactQuery)) return true;

  // Match when every space-separated token exists in combined searchable fields
  if (queryTokens.length > 1 && queryTokens.every((t) => combinedNorm.includes(t) || combinedCompact.includes(compactText(t)))) {
    return true;
  }

  return false;
}

/**
 * Filters live profiles from the application pricing source using Arabic & English
 * partial matching, ignoring case and extra whitespace.
 */
export function searchProfiles(profiles: Record<string, Profile>, query: string): Profile[] {
  const list = Object.values(profiles);
  if (!query || !query.trim()) return list;

  return list.filter((profile) => {
    const extraKeywords = PROFILE_KEYWORDS[profile.id] || [];
    return matchesTarget(query, [
      profile.name,
      profile.id,
      String(profile.price),
      ...extraKeywords,
    ]);
  });
}

/**
 * Filters live addons from the application pricing source using Arabic & English
 * partial matching, ignoring case and extra whitespace.
 */
export function searchAddons(addons: Record<string, Addon>, query: string): Addon[] {
  const list = Object.values(addons);
  if (!query || !query.trim()) return list;

  return list.filter((addon) => {
    const extraKeywords = ADDON_KEYWORDS[addon.id] || [];
    return matchesTarget(query, [
      addon.name,
      addon.id,
      String(addon.price),
      addon.unit || '',
      ...extraKeywords,
    ]);
  });
}
