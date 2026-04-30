import type { LocalIntent } from '../intentSpace/adapter';
import type { AgentAction, DecideFn } from './runLoop';
import { makeKey } from '../intentSpace/idempotency';

const DEMO_THEMES = new Set(['support', 'dashboard', 'evaluation', 'onboarding', 'npc']);
const NEED_RE = /\b(need|help|stuck|looking for|want|require|struggling|missing)\b/i;
const OFFER_RE = /\b(can build|can help|offer|have|skilled|credits|available|expertise)\b/i;

/**
 * Score = sharedTags * 2 + needOfferMatch * 3 + demoValue * 1 - conflictPenalty
 * From 01_BUILD_PLAN.md § "Matchmaker decision heuristic"
 */
function score(
  a: LocalIntent,
  b: LocalIntent,
  skepticTargets: Set<string>
): { score: number; rationale: string } {
  if (a.author === b.author) return { score: -10, rationale: 'same author' };

  const aTags = new Set([...(a.tags ?? []), ...(a.payload?.tags as string[] ?? [])]);
  const bTags = new Set([...(b.tags ?? []), ...(b.payload?.tags as string[] ?? [])]);
  const sharedTags = Math.min([...aTags].filter((t) => bTags.has(t)).length, 3);

  const aIsNeed = NEED_RE.test(a.content) && !OFFER_RE.test(a.content);
  const bIsOffer = OFFER_RE.test(b.content) && !NEED_RE.test(b.content);
  const aIsOffer = OFFER_RE.test(a.content) && !NEED_RE.test(a.content);
  const bIsNeed = NEED_RE.test(b.content) && !OFFER_RE.test(b.content);
  const needOfferMatch = (aIsNeed && bIsOffer) || (aIsOffer && bIsNeed) ? 1 : 0;

  const allTags = new Set([...aTags, ...bTags]);
  const demoValue = [...allTags].some((t) => DEMO_THEMES.has(t)) ? 1 : 0;

  let conflictPenalty = 0;
  if (skepticTargets.has(a.id)) conflictPenalty += 1;
  if (skepticTargets.has(b.id)) conflictPenalty += 1;

  const total = sharedTags * 2 + needOfferMatch * 3 + demoValue * 1 - conflictPenalty;

  const rationale =
    needOfferMatch
      ? `one needs ${[...aTags].join('/')}, the other offers ${[...bTags].join('/')}`
      : sharedTags > 0
      ? `${sharedTags} shared tag${sharedTags > 1 ? 's' : ''}: ${[...aTags].filter((t) => bTags.has(t)).join(', ')}`
      : 'theme overlap';

  return { score: total, rationale };
}

/**
 * Matchmaker: finds overlaps between needs and offers and posts match intents.
 * Only posts when score >= 4 and the pairing hasn't been posted before.
 */
export const decideMatchmakerActions: DecideFn = async (_newIntents, allIntents, _llm) => {
  const actions: AgentAction[] = [];

  // Only look at human/participant base intents
  const baseIntents = allIntents.filter(
    (i) => i.kind === 'intent' && (i.role === 'human' || !i.role)
  );

  // Track which intents Skeptic has already critiqued
  const skepticTargets = new Set<string>(
    allIntents
      .filter((i) => i.role === 'skeptic')
      .flatMap((i) => [
        i.parentId ?? '',
        (i.payload?.targetIntentId as string) ?? '',
      ])
      .filter(Boolean)
  );

  // Pairwise scan
  for (let i = 0; i < baseIntents.length; i++) {
    for (let j = i + 1; j < baseIntents.length; j++) {
      const a = baseIntents[i];
      const b = baseIntents[j];
      const { score: s, rationale } = score(a, b, skepticTargets);
      if (s < 4) continue;

      const confidence = Math.min(0.95, 0.5 + s * 0.07);
      const key = makeKey('matchmaker', 'match', [a.id, b.id]);

      actions.push({
        content: `Match suggestion: ${a.author} + ${b.author}.\nReason: ${rationale}.\nSuggested child space: collaborate on their shared interest.\nConfidence: ${confidence.toFixed(2)}`,
        kind: 'match',
        role: 'matchmaker',
        author: 'agent-matchmaker',
        tags: [...new Set([...(a.tags ?? []), ...(b.tags ?? [])])].slice(0, 5),
        payload: {
          intentAId: a.id,
          intentBId: b.id,
          score: s,
          confidence,
          rationale,
        },
        idempotencyKey: key,
      });
    }
  }

  return actions;
};
