import type { LocalIntent } from '../intentSpace/adapter';
import type { AgentAction, DecideFn } from './runLoop';
import { makeKey } from '../intentSpace/idempotency';

const NEED_RE = /\b(need|help|stuck|looking for|want|require|struggling|missing)\b/i;
const OFFER_RE = /\b(can build|can help|offer|have|skilled|credits|available|expertise)\b/i;
const THEME_MAP: Record<string, string[]> = {
  'support-ops': ['support', 'customer', 'swarm'],
  'frontend': ['frontend', 'dashboard', 'ui', 'vercel', 'react'],
  'evaluation': ['evaluation', 'evaluator', 'diligence', 'assess'],
  'onboarding': ['onboarding', 'setup', 'buddy'],
  'npc-coordination': ['npc', 'village', 'game'],
};

function detectTheme(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [theme, keywords] of Object.entries(THEME_MAP)) {
    if (keywords.some((kw) => lower.includes(kw))) return theme;
  }
  return null;
}

function detectNeedOffer(text: string): 'need' | 'offer' | null {
  const isNeed = NEED_RE.test(text);
  const isOffer = OFFER_RE.test(text);
  if (isNeed && !isOffer) return 'need';
  if (isOffer && !isNeed) return 'offer';
  return null;
}

/**
 * Scout: per-intent annotations. Only acts on human/participant posts (kind=intent).
 * Posts a tag intent for each new intent worth annotating.
 */
export const decideScoutActions: DecideFn = async (newIntents, _all, _llm) => {
  const actions: AgentAction[] = [];

  for (const intent of newIntents) {
    // Only annotate raw human intents
    if (intent.kind !== 'intent' || intent.role === 'scout') continue;

    // Theme tag
    const theme = detectTheme(intent.content);
    if (theme) {
      const key = makeKey('scout', 'tag', [intent.id, theme]);
      actions.push({
        content: `tag: ${theme}`,
        parentId: intent.id,
        spaceId: intent.spaceId,
        kind: 'tag',
        role: 'scout',
        author: 'agent-scout',
        tags: [theme],
        payload: { targetIntentId: intent.id, tag: theme },
        idempotencyKey: key,
      });
    }

    // Need/offer classification
    const classification = detectNeedOffer(intent.content);
    if (classification) {
      const key = makeKey('scout', 'tag', [intent.id, `need-offer:${classification}`]);
      actions.push({
        content: `this looks like a ${classification}`,
        parentId: intent.id,
        spaceId: intent.spaceId,
        kind: 'tag',
        role: 'scout',
        author: 'agent-scout',
        tags: [classification],
        payload: {
          targetIntentId: intent.id,
          classification,
          confidence: 0.8,
        },
        idempotencyKey: key,
      });
    }

    // Duplicate / low-signal warning (vague)
    const isVague = /\b(something|anything|general|not sure|maybe)\b/i.test(intent.content);
    if (isVague && !theme) {
      const key = makeKey('scout', 'tag', [intent.id, 'low-signal']);
      actions.push({
        content: 'tag: vague (low signal)',
        parentId: intent.id,
        spaceId: intent.spaceId,
        kind: 'tag',
        role: 'scout',
        author: 'agent-scout',
        tags: ['vague', 'low-signal'],
        payload: { targetIntentId: intent.id, tag: 'low-signal', confidence: 0.45 },
        idempotencyKey: key,
      });
    }
  }

  return actions;
};
