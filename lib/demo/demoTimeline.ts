import type { IntentSpaceAdapter, LocalIntent } from '../intentSpace/adapter';
import { ROOT_SPACE_ID } from '../intentSpace/mockAdapter';
import { makeKey } from '../intentSpace/idempotency';
import { seenKey } from '../intentSpace/idempotency';
import { seedIntents } from './seedIntents';

export type TimelineEntry = {
  t: number;  // ms from start
  agent: string;
  label: string;
  execute: (adapter: IntentSpaceAdapter, ctx: DemoContext) => Promise<void>;
};

export type DemoContext = {
  /** intentId of each seeded participant (populated at t=0) */
  seedIds: Record<string, string>;
  /** intentId of the main matchmaker post */
  matchIntentId: string;
  /** spaceId of the child space created from the match */
  matchSpaceId: string;
  /** intentId of the PROMISE post */
  promiseIntentId: string;
};

export function buildDemoTimeline(): TimelineEntry[] {
  return [
    {
      t: 0,
      agent: 'seed',
      label: 'Post all 6 seed intents',
      execute: async (adapter, ctx) => {
        for (const seed of seedIntents) {
          const key = makeKey('seed', 'intent', [seed.author]);
          if (await seenKey(adapter, key)) continue;
          const { intentId } = await adapter.post({
            content: seed.content,
            author: seed.author,
            kind: 'intent',
            tags: [...seed.tags],
            spaceId: ROOT_SPACE_ID,
            idempotencyKey: key,
          });
          ctx.seedIds[seed.author] = intentId;
        }
      },
    },
    {
      t: 1500,
      agent: 'scout',
      label: 'Tag participant-a → support-ops, need',
      execute: async (adapter, ctx) => {
        const intentId = ctx.seedIds['participant-a'];
        if (!intentId) return;
        await tryPost(adapter, {
          content: 'tag: support-ops',
          parentId: intentId,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-scout',
          role: 'scout',
          kind: 'tag',
          tags: ['support-ops'],
          payload: { targetIntentId: intentId, tag: 'support-ops' },
          idempotencyKey: makeKey('scout', 'tag', [intentId, 'support-ops']),
        });
        await tryPost(adapter, {
          content: 'this looks like a need',
          parentId: intentId,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-scout',
          role: 'scout',
          kind: 'tag',
          tags: ['need'],
          payload: { targetIntentId: intentId, classification: 'need', confidence: 0.88 },
          idempotencyKey: makeKey('scout', 'tag', [intentId, 'need-offer:need']),
        });
      },
    },
    {
      t: 2200,
      agent: 'scout',
      label: 'Tag participant-b → frontend, offer',
      execute: async (adapter, ctx) => {
        const intentId = ctx.seedIds['participant-b'];
        if (!intentId) return;
        await tryPost(adapter, {
          content: 'tag: frontend',
          parentId: intentId,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-scout',
          role: 'scout',
          kind: 'tag',
          tags: ['frontend'],
          payload: { targetIntentId: intentId, tag: 'frontend' },
          idempotencyKey: makeKey('scout', 'tag', [intentId, 'frontend']),
        });
        await tryPost(adapter, {
          content: 'this looks like an offer',
          parentId: intentId,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-scout',
          role: 'scout',
          kind: 'tag',
          tags: ['offer'],
          payload: { targetIntentId: intentId, classification: 'offer', confidence: 0.85 },
          idempotencyKey: makeKey('scout', 'tag', [intentId, 'need-offer:offer']),
        });
      },
    },
    {
      t: 3000,
      agent: 'scout',
      label: 'Tag participant-f → vague (low signal)',
      execute: async (adapter, ctx) => {
        const intentId = ctx.seedIds['participant-f'];
        if (!intentId) return;
        await tryPost(adapter, {
          content: 'tag: vague (low signal)',
          parentId: intentId,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-scout',
          role: 'scout',
          kind: 'tag',
          tags: ['vague', 'low-signal'],
          payload: { targetIntentId: intentId, tag: 'low-signal', confidence: 0.45 },
          idempotencyKey: makeKey('scout', 'tag', [intentId, 'low-signal']),
        });
      },
    },
    {
      t: 4500,
      agent: 'matchmaker',
      label: 'Post match: participant-a + participant-b, score 7, confidence 0.84',
      execute: async (adapter, ctx) => {
        const aId = ctx.seedIds['participant-a'];
        const bId = ctx.seedIds['participant-b'];
        if (!aId || !bId) return;
        const key = makeKey('matchmaker', 'match', [aId, bId]);
        if (await seenKey(adapter, key)) return;
        const { intentId } = await adapter.post({
          content: 'Match suggestion: participant-a + participant-b.\nReason: one needs frontend/demo support, the other offers Vercel dashboard speed.\nSuggested child space: turn the support swarm into a visible no-dispatcher dashboard.\nConfidence: 0.84',
          spaceId: ROOT_SPACE_ID,
          author: 'agent-matchmaker',
          role: 'matchmaker',
          kind: 'match',
          tags: ['support', 'frontend', 'dashboard'],
          payload: { intentAId: aId, intentBId: bId, score: 7, confidence: 0.84, rationale: 'one needs frontend/demo support, the other offers Vercel dashboard speed' },
          idempotencyKey: key,
        });
        ctx.matchIntentId = intentId;
      },
    },
    {
      t: 6000,
      agent: 'matchmaker',
      label: 'Enter match intent → create child space',
      execute: async (adapter, ctx) => {
        if (!ctx.matchIntentId) return;
        const { spaceId } = await adapter.enter({ intentId: ctx.matchIntentId });
        ctx.matchSpaceId = spaceId;
      },
    },
    {
      t: 7500,
      agent: 'participant-standin',
      label: 'PROMISE in child space (participant-b: "I will build the dashboard")',
      execute: async (adapter, ctx) => {
        if (!ctx.matchIntentId || !ctx.matchSpaceId) return;
        const key = makeKey('participant-standin', 'promise', [ctx.matchIntentId, 'participant-b']);
        if (await seenKey(adapter, key)) return;
        const { intentId } = await adapter.post({
          content: 'PROMISE: I will build the dashboard component for the support swarm. Starting now.',
          parentId: ctx.matchIntentId,
          spaceId: ctx.matchSpaceId,
          author: 'participant-b',
          role: 'participant-standin',
          kind: 'promise',
          payload: { demo: true, label: 'PROMISE' },
          idempotencyKey: key,
        });
        ctx.promiseIntentId = intentId;
      },
    },
    {
      t: 9000,
      agent: 'participant-standin',
      label: 'ACCEPT in child space (participant-a: "yes, let\'s pair")',
      execute: async (adapter, ctx) => {
        if (!ctx.matchIntentId || !ctx.matchSpaceId) return;
        const key = makeKey('participant-standin', 'accept', [ctx.promiseIntentId || ctx.matchIntentId, 'participant-a']);
        if (await seenKey(adapter, key)) return;
        await adapter.post({
          content: "ACCEPT: Yes, let's pair on this. Sharing repo link in this space now.",
          parentId: ctx.promiseIntentId || ctx.matchIntentId,
          spaceId: ctx.matchSpaceId,
          author: 'participant-a',
          role: 'participant-standin',
          kind: 'accept',
          payload: { demo: true, label: 'ACCEPT' },
          idempotencyKey: key,
        });
      },
    },
    {
      t: 10500,
      agent: 'skeptic',
      label: 'Critique participant-f: vague intent, recommend specific ask',
      execute: async (adapter, ctx) => {
        const intentId = ctx.seedIds['participant-f'];
        if (!intentId) return;
        const key = makeKey('skeptic', 'critique', [intentId]);
        if (await seenKey(adapter, key)) return;
        await adapter.post({
          content: `Critique: This intent is too vague to match.\n"I want to build something with AI agents" — overlap is only "AI agents," not a concrete need/offer pair.\nRecommend: post a specific ask before a child space is created.\nConfidence: 0.85`,
          parentId: intentId,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-skeptic',
          role: 'skeptic',
          kind: 'critique',
          tags: ['vague', 'needs-specificity'],
          payload: { targetIntentId: intentId, reason: 'vague-intent', confidence: 0.85 },
          idempotencyKey: key,
        });
      },
    },
    {
      t: 12000,
      agent: 'town-crier',
      label: 'Post room summary: clusters, watch items',
      execute: async (adapter, _ctx) => {
        const time = new Date().toLocaleTimeString();
        const key = makeKey('town-crier', 'summary', [`demo-${time}`]);
        if (await seenKey(adapter, key)) return;
        await adapter.post({
          content: `Room brief, ${time}:\n- Emerging cluster: support/customer operations agents\n- Emerging cluster: visible evaluation trails\n- Unblocked opportunity: dashboard builders can help protocol-heavy teams\n- Watch item: onboarding friction is recurring\n- Suggested next scan: look for people offering setup help`,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-town-crier',
          role: 'town-crier',
          kind: 'summary',
          tags: ['support-ops', 'evaluation', 'frontend'],
          payload: { topThemes: ['support-ops', 'frontend', 'evaluation'] },
          idempotencyKey: key,
        });
      },
    },
    {
      t: 13500,
      agent: 'narrator',
      label: 'Post 30s pitch derived from posts above',
      execute: async (adapter, _ctx) => {
        const key = makeKey('narrator', 'pitch', [ROOT_SPACE_ID, 'demo-final']);
        if (await seenKey(adapter, key)) return;
        await adapter.post({
          content: `Five agents ran independent loops against a shared Intent Space. No planner. No queue.\n\nScout tagged needs and offers. Matchmaker proposed a high-confidence pairing with visible rationale. The pair opened a child space. Participant Stand-in posted PROMISE and ACCEPT — the lifecycle is real, not a label.\n\nSkeptic challenged the vague "AI agents" post. Town Crier named the emerging clusters.\n\nIf you removed run-all-agents and started each loop in five terminals, this would behave identically. The room is the only shared state.`,
          spaceId: ROOT_SPACE_ID,
          author: 'agent-narrator',
          role: 'narrator',
          kind: 'summary',
          tags: ['pitch', 'demo-narrative'],
          payload: { beat: 'final', demo: true },
          idempotencyKey: key,
        });
      },
    },
  ];
}

async function tryPost(adapter: IntentSpaceAdapter, input: Parameters<IntentSpaceAdapter['post']>[0]) {
  try {
    await adapter.post(input);
  } catch (err) {
    console.error('[demo-timeline] post error:', err);
  }
}
