const STOPWORDS = new Set([
  // English
  'a','an','the','and','or','but','in','on','at','to','for','of','with',
  'by','from','is','are','was','were','be','been','being','have','has',
  'had','do','does','did','will','would','could','should','may','might',
  'must','can','this','that','these','those','it','its','we','you','he',
  'she','they','them','their','our','your','my','i','me','us','not','no',
  'so','if','as','up','out','about','into','through','than','more','also',
  'all','any','both','each','few','most','other','some','such','only',
  'own','same','then','there','when','where','which','who','how','what',
  'page','site','website','content','get','use','using','used','make',
  'new','one','two','three','just','like','well','back','even','still',
  // Polish function words
  'się','nie','jak','tak','czy','ale','że','to','co','po','na','za','od',
  'do','we','ze','dla','przy','bez','przez','nad','pod','przed','między',
  'więc','już','też','jestem','jest','są','był','była','było',
  'jego','jej','ich','tego','tej','ten','tam','pan','pani','roku','lat',
  'który','która','które','których','którym','którą',
  'oraz','czy','sobie','może','być','tym','tych','tego',
  // Polish marketing adjectives — not useful as standalone SEO keywords
  'bezpośredni','bezpośrednia','bezpośrednie','bezpośrednio',
  'komfortowy','komfortowa','komfortowe','komfortowych',
  'doskonały','doskonała','doskonałe','doskonałych',
  'idealny','idealna','idealne','idealnych',
  'wyjątkowy','wyjątkowa','wyjątkowe','wyjątkowych',
  'piękny','piękna','piękne','pięknych',
  'nowoczesny','nowoczesna','nowoczesne','nowoczesnych',
  'luksusowy','luksusowa','luksusowe','luksusowych',
  'wysoki','wysoka','wysokie','wysokiej','wysokim',
  'nowy','nowa','nowe','nowej','nowym',
  'duży','duża','duże','dużej','dużym',
  'mały','mała','małe','małej','małym',
  // Polish generic nouns — too vague as standalone keywords
  'zapraszamy','zapewniamy','polecamy','oferujemy',
  'informacja','informacje','informacji',
  'kontakt','adres',
  'opcja','opcje','opcji',
  'usługa','usługi','usług',
]);

// Minimum shared-prefix length to consider two unigrams the same keyword family.
// 7 chars covers Polish inflection well: "szlarska"/"szklarskiej" share "szklars" (7).
const MIN_DEDUP_PREFIX = 7;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function countKeywordOccurrences(text: string, keyword: string): number {
  if (!keyword) return 0;
  const escaped = escapeRegExp(keyword.toLowerCase());
  return (text.toLowerCase().match(new RegExp(`\\b${escaped}\\b`, 'g')) ?? []).length;
}

// Returns true when `candidate` is likely an inflected form of `base`
// (or vice-versa) based on shared prefix length.
function isInflectionOf(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.includes(' ') || b.includes(' ')) return false; // bigrams handled separately
  const shorter = a.length <= b.length ? a : b;
  const longer  = a.length <= b.length ? b : a;
  if (shorter.length < 4) return false;
  const prefixLen = Math.min(MIN_DEDUP_PREFIX, Math.floor(shorter.length * 0.85));
  return longer.startsWith(shorter.slice(0, prefixLen));
}

export function inferKeywords(
  title: string,
  h1: string,
  h2s: string[],
  bodyText = '',
  topN = 5,
): string[] {
  const headingText = [title, h1, ...h2s].join(' ');

  // ── Unigram frequency ────────────────────────────────────────────────────────
  const freq = new Map<string, number>();

  const addTokens = (text: string, weight: number, minLen = 3) => {
    const tokens = text.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
    for (const t of tokens) {
      if (t.length < minLen || STOPWORDS.has(t)) continue;
      freq.set(t, (freq.get(t) ?? 0) + weight);
    }
  };

  addTokens(headingText, 1.0);      // headings carry full weight
  addTokens(bodyText, 0.12, 4);     // body text adds signal, longer tokens only

  // ── Bigram detection ─────────────────────────────────────────────────────────
  // Look for pairs of consecutive non-stopword tokens — catches "szlarska poręba",
  // "szklarska poręba", "wynajem apartamentu", etc.
  const bigramFreq = new Map<string, number>();
  const allTokens = (headingText + ' ' + bodyText).toLowerCase().match(/\p{L}{3,}/gu) ?? [];
  for (let i = 0; i < allTokens.length - 1; i++) {
    const a = allTokens[i] ?? '';
    const b = allTokens[i + 1] ?? '';
    if (a && b && !STOPWORDS.has(a) && !STOPWORDS.has(b) && a.length >= 4 && b.length >= 4) {
      const bg = `${a} ${b}`;
      bigramFreq.set(bg, (bigramFreq.get(bg) ?? 0) + 1);
    }
  }

  // ── Build candidate list ─────────────────────────────────────────────────────
  const candidates: [string, number][] = [];

  // Bigrams that appear 2+ times earn a slot — their score = component unigram scores + count
  for (const [bg, count] of bigramFreq) {
    if (count >= 2) {
      const parts = bg.split(' ');
      const a = parts[0] ?? '';
      const b = parts[1] ?? '';
      const score = (freq.get(a) ?? 0) + (freq.get(b) ?? 0) + count * 0.5;
      candidates.push([bg, score]);
    }
  }

  for (const [word, score] of freq) {
    candidates.push([word, score]);
  }

  candidates.sort((a, b) => b[1] - a[1] || b[0].length - a[0].length);

  // ── Dedup and select ─────────────────────────────────────────────────────────
  const selected: string[] = [];
  for (const [word] of candidates) {
    if (selected.length >= topN) break;

    const dupeIdx = selected.findIndex((sel) => {
      // Bigram subsumes one of its component unigrams
      if (word.includes(' ') && !sel.includes(' ') && word.split(' ').includes(sel)) return true;
      if (sel.includes(' ')  && !word.includes(' ') && sel.split(' ').includes(word)) return true;
      // Inflected unigram variants
      return isInflectionOf(word, sel);
    });

    if (dupeIdx >= 0) {
      // Prefer the shorter (= more base-form) unigram; bigrams always win over unigrams
      const existing = selected[dupeIdx] ?? '';
      const existingIsBigram = existing.includes(' ');
      const candidateIsBigram = word.includes(' ');
      if (!existingIsBigram && !candidateIsBigram && word.length < existing.length) {
        selected[dupeIdx] = word; // replace inflected form with shorter base form
      }
      // else: keep existing (bigram or longer-but-already-good)
    } else {
      selected.push(word);
    }
  }

  return selected;
}

export function inferKeyword(title: string, h1: string, h2s: string[]): string {
  return inferKeywords(title, h1, h2s, '', 1)[0] ?? '';
}
