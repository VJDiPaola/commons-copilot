/**
 * Live Intent Space adapter.
 *
 * TODO (pre-flight checklist from 01_BUILD_PLAN.md § T+90):
 * 1. Set INTENT_SPACE_ORIGIN, INTENT_SPACE_ID, INTENT_SPACE_TOKEN, INTENT_SPACE_AGENT_PRINCIPAL in .env.local
 * 2. Run `npx tsx scripts/verify-live-adapter.ts` — must exit 0 before wiring this.
 * 3. Replace each TODO below with the real SDK/HTTP call for the live endpoint.
 * 4. Test round-trip: post → scan back → enter → post child → scan child space.
 * 5. If any step fails, keep mock and update README with failure mode.
 */

import type { IntentSpaceAdapter } from './adapter';

const ORIGIN = process.env.INTENT_SPACE_ORIGIN ?? '';
const SPACE_ID = process.env.INTENT_SPACE_ID ?? '';
const TOKEN = process.env.INTENT_SPACE_TOKEN ?? '';

function headers() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${TOKEN}`,
  };
}

export function createLiveAdapter(): IntentSpaceAdapter {
  if (!ORIGIN || !SPACE_ID || !TOKEN) {
    throw new Error(
      'Live adapter requires INTENT_SPACE_ORIGIN, INTENT_SPACE_ID, and INTENT_SPACE_TOKEN env vars. ' +
        'Use the mock adapter or set these in .env.local.'
    );
  }

  return {
    async post(input) {
      // TODO: replace with real SDK call, e.g. commons.post({ spaceId: SPACE_ID, ...input })
      const res = await fetch(`${ORIGIN}/spaces/${SPACE_ID}/intents`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error(`live post failed: ${res.status} ${await res.text()}`);
      const data = await res.json();
      return { intentId: data.id ?? data.intentId };
    },

    async scan({ spaceId, since }) {
      // TODO: replace with real SDK call, e.g. commons.scan({ spaceId, since })
      const url = new URL(`${ORIGIN}/spaces/${spaceId}/intents`);
      if (since) url.searchParams.set('since', since);
      const res = await fetch(url.toString(), { headers: headers() });
      if (!res.ok) throw new Error(`live scan failed: ${res.status} ${await res.text()}`);
      const data = await res.json();
      return { intents: data.intents ?? data, nextCursor: data.nextCursor };
    },

    async enter({ intentId }) {
      // TODO: replace with real SDK call, e.g. commons.enter({ intentId })
      const res = await fetch(`${ORIGIN}/intents/${intentId}/enter`, {
        method: 'POST',
        headers: headers(),
      });
      if (!res.ok) throw new Error(`live enter failed: ${res.status} ${await res.text()}`);
      const data = await res.json();
      return { spaceId: data.spaceId, parentIntentId: intentId };
    },

    async getAll(spaceId?: string) {
      const sid = spaceId ?? SPACE_ID;
      const res = await fetch(`${ORIGIN}/spaces/${sid}/intents`, { headers: headers() });
      if (!res.ok) throw new Error(`live getAll failed: ${res.status}`);
      const data = await res.json();
      return data.intents ?? data;
    },

    async reset() {
      throw new Error('reset() is not supported on the live adapter');
    },
  };
}
