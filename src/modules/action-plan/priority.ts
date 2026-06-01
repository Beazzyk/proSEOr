import type { KeywordProposal } from '../ai/types';
import type { GscPageData } from '../google/types';

export type Priority = 'High' | 'Medium' | 'Low';

const DIFFICULTY_TO_NUM: Record<string, number> = {
  low: 25,
  medium: 50,
  high: 75,
};

function computeScore(proposal: KeywordProposal, gscData: GscPageData | null): number {
  const diffNum = DIFFICULTY_TO_NUM[proposal.difficulty] ?? 50;
  const diffFactor = 1 - diffNum / 100;

  if (!gscData) {
    return diffFactor;
  }

  const gscRow = gscData.topQueries.find(
    (q) => q.query.toLowerCase() === proposal.keyword.toLowerCase(),
  );
  if (!gscRow) {
    // No GSC match for this keyword — degrade gracefully to difficulty-only
    return diffFactor;
  }

  const positionFactor = 1 - gscRow.position / 100;
  return gscRow.impressions * positionFactor * diffFactor;
}

export function computeKeywordPriorities(
  proposals: KeywordProposal[],
  gscData: GscPageData | null,
): (KeywordProposal & { priority: Priority })[] {
  if (proposals.length === 0) return [];

  const scored = proposals.map((p) => ({ proposal: p, score: computeScore(p, gscData) }));
  // Sort descending — rank 0 = highest score = High priority
  const sorted = [...scored].sort((a, b) => b.score - a.score);
  const n = proposals.length;

  // Tertile boundaries: ensure at least 1 item in High and Low tiers for small sets
  const highCount = Math.max(1, Math.round(n / 3));
  const lowCount = Math.max(1, Math.round(n / 3));

  return proposals.map((p) => {
    const rank = sorted.findIndex((s) => s.proposal === p);
    let priority: Priority;
    if (rank < highCount) {
      priority = 'High';
    } else if (rank >= n - lowCount) {
      priority = 'Low';
    } else {
      priority = 'Medium';
    }
    return { ...p, priority };
  });
}
