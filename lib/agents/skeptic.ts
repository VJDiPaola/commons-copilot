import type { LocalIntent } from '../intentSpace/adapter';
import type { AgentAction, DecideFn } from './runLoop';
import { makeKey } from '../intentSpace/idempotency';

const VAGUE_RE = /\b(ai agents?|something with|anything|general|not sure|maybe|not picked|haven.t picked)\b/i;
const SPECIFIC_RE = /\b(dashboard|evaluation|support|onboarding|npc|vercel|diligence)\b/i;
const WEAK_MATCH_CONFIDENCE = 0.55;

/**
 * Skeptic: challenges weak coordination. One critique per target.
 * - Critiques vague human intents
 * - Critiques low-confidence match posts
 */
export const decideSkepticActions: DecideFn = async (_newIntents, allIntents, _llm) => {
  const actions: AgentAction[] = [];

  // Track what Skeptic has already critiqued
  const alreadyCritiqued = new Set<string>(
    allIntents
      .filter((i) => i.role === 'skeptic')
      .map((i) => (i.payload?.targetIntentId as string) ?? i.parentId ?? '')
      .filter(Boolean)
  );

  // 1. Critique vague human intents
  for (const intent of allIntents) {
    if (intent.kind !== 'intent' || intent.role) continue; // only human intents
    if (alreadyCritiqued.has(intent.id)) continue;

    const isVague = VAGUE_RE.test(intent.content);
    const isSpecific = SPECIFIC_RE.test(intent.content);

    if (isVague && !isSpecific) {
      const key = makeKey('skeptic', 'critique', [intent.id]);
      actions.push({
        content: `Critique: This intent is too vague to match.\n"${intent.content.slice(0, 80)}" — overlap is only "AI agents," not a concrete need/offer pair.\nRecommend: post a specific ask before a child space is created.\nConfidence: 0.85`,
        parentId: intent.id,
        spaceId: intent.spaceId,
        kind: 'critique',
        role: 'skeptic',
        author: 'agent-skeptic',
        tags: ['vague', 'needs-specificity'],
        payload: {
          targetIntentId: intent.id,
          reason: 'vague-intent',
          confidence: 0.85,
        },
        idempotencyKey: key,
      });
    }
  }

  // 2. Critique weak match posts
  for (const intent of allIntents) {
    if (intent.kind !== 'match') continue;
    if (alreadyCritiqued.has(intent.id)) continue;

    const confidence = (intent.payload?.confidence as number) ?? 1;
    const matchScore = (intent.payload?.score as number) ?? 10;

    if (confidence < WEAK_MATCH_CONFIDENCE || matchScore < 5) {
      const key = makeKey('skeptic', 'critique', [intent.id]);
      actions.push({
        content: `Critique: This match is weak.\nConfidence ${confidence.toFixed(2)} is below threshold. Recommend no child space until one side posts a specific ask.\nConfidence: 0.72`,
        parentId: intent.id,
        spaceId: intent.spaceId,
        kind: 'critique',
        role: 'skeptic',
        author: 'agent-skeptic',
        tags: ['weak-match'],
        payload: {
          targetIntentId: intent.id,
          reason: 'low-confidence-match',
          originalConfidence: confidence,
          confidence: 0.72,
        },
        idempotencyKey: key,
      });
    }
  }

  return actions;
};
