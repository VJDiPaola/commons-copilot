import type { LLMProvider, ClassifyResult } from './provider';

/**
 * Stub provider — fully deterministic, rule-based, zero API keys required.
 * The on-stage demo path must work with this provider alone.
 */

const NEED_KEYWORDS = /\b(need|help|stuck|looking for|want|require|struggling|missing)\b/i;
const OFFER_KEYWORDS = /\b(can build|can help|offer|have|skilled|credits|available|expertise)\b/i;

const WEAK_SIGNALS = /\b(ai agents?|something|anything|general|vague|not sure)\b/i;

const THEME_MAP: Record<string, string[]> = {
  'support-ops': ['support', 'customer', 'swarm', 'helpdesk'],
  'frontend': ['frontend', 'dashboard', 'ui', 'vercel', 'react', 'visual'],
  'evaluation': ['evaluation', 'evaluator', 'judge', 'diligence', 'assess'],
  'onboarding': ['onboarding', 'setup', 'buddy', 'stuck', 'start'],
  'npc-coordination': ['npc', 'village', 'game', 'coordinate', 'script'],
};

function detectTheme(text: string): string {
  const lower = text.toLowerCase();
  for (const [theme, keywords] of Object.entries(THEME_MAP)) {
    if (keywords.some((kw) => lower.includes(kw))) return theme;
  }
  return 'general';
}

function detectNeedOffer(text: string): 'need' | 'offer' | 'unknown' {
  const isNeed = NEED_KEYWORDS.test(text);
  const isOffer = OFFER_KEYWORDS.test(text);
  if (isNeed && !isOffer) return 'need';
  if (isOffer && !isNeed) return 'offer';
  return 'unknown';
}

export function createStubProvider(): LLMProvider {
  return {
    name: 'stub',

    async classify(prompt: string): Promise<ClassifyResult> {
      const lower = prompt.toLowerCase();

      // Need/offer classification
      if (lower.includes('need') || lower.includes('offer') || lower.includes('classify')) {
        const label = detectNeedOffer(prompt);
        const isWeak = WEAK_SIGNALS.test(prompt);
        return {
          label,
          confidence: isWeak ? 0.45 : label === 'unknown' ? 0.5 : 0.82,
          rationale: isWeak
            ? 'Intent is too vague to classify confidently'
            : `Keyword signals suggest this is a ${label}`,
        };
      }

      // Theme tagging
      if (lower.includes('tag') || lower.includes('theme') || lower.includes('topic')) {
        const theme = detectTheme(prompt);
        return {
          label: theme,
          confidence: theme === 'general' ? 0.4 : 0.78,
          rationale: `Content matches the ${theme} cluster`,
        };
      }

      // Match quality
      if (lower.includes('match') || lower.includes('pair') || lower.includes('overlap')) {
        const isWeak = WEAK_SIGNALS.test(prompt);
        return {
          label: isWeak ? 'weak-match' : 'strong-match',
          confidence: isWeak ? 0.35 : 0.84,
          rationale: isWeak ? 'Overlap is too generic' : 'Concrete need/offer pairing found',
        };
      }

      return { label: 'general', confidence: 0.5, rationale: 'No specific signal detected' };
    },

    async summarize(prompt: string): Promise<string> {
      // Deterministic template summary for demo
      const themes = Object.keys(THEME_MAP)
        .filter((t) => prompt.toLowerCase().includes(t.replace('-', ' ').split('-')[0]))
        .slice(0, 3);

      const bullets = [
        themes.length > 0
          ? `- Emerging cluster: ${themes.join(', ')}`
          : '- Emerging cluster: general agent coordination',
        '- Active need/offer pairs detected in the room',
        '- Onboarding friction flagged as a recurring theme',
        '- Dashboard and evaluation threads are most active',
        '- Recommend: frontend builders connect with protocol-heavy teams',
      ];
      return bullets.join('\n');
    },
  };
}
