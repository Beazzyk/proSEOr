const STOPWORDS = new Set([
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
]);

/**
 * Infer the primary target keyword from page content.
 * Splits title + H1 + H2s into tokens, removes stopwords,
 * returns the highest-frequency remaining term.
 */
export function inferKeyword(
  title: string,
  h1: string,
  h2s: string[],
): string {
  const text = [title, h1, ...h2s].join(' ').toLowerCase();
  const tokens = text.match(/[a-z]{3,}/g) ?? [];

  const freq = new Map<string, number>();
  for (const token of tokens) {
    if (STOPWORDS.has(token)) continue;
    freq.set(token, (freq.get(token) ?? 0) + 1);
  }

  if (freq.size === 0) return '';

  let best = '';
  let bestCount = 0;
  for (const [word, count] of freq) {
    if (count > bestCount) {
      bestCount = count;
      best = word;
    }
  }
  return best;
}
