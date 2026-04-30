import type { IntentSpaceAdapter } from '../intentSpace/adapter';
import type { AgentAction } from './runLoop';
import { makeKey } from '../intentSpace/idempotency';
import { seenKey } from '../intentSpace/idempotency';

/**
 * Participant Stand-in: Demo Mode only.
 * Posts PROMISE / ACCEPT / COMPLETE lifecycle events inside a match's child space
 * so the full lifecycle executes on stage without requiring a real human.
 *
 * NOT part of the Wild Mode agent loop — only called from demoTimeline.ts.
 */

export async function postPromise(
  adapter: IntentSpaceAdapter,
  matchIntentId: string,
  spaceId: string,
  author: string,
  content: string
): Promise<string> {
  const key = makeKey('participant-standin', 'promise', [matchIntentId, author]);
  if (await seenKey(adapter, key)) {
    console.log(`[participant-standin] skip PROMISE (idempotency): ${key}`);
    return '';
  }
  const { intentId } = await adapter.post({
    content,
    parentId: matchIntentId,
    spaceId,
    author,
    role: 'participant-standin',
    kind: 'promise',
    payload: { demo: true, label: 'PROMISE' },
    idempotencyKey: key,
  });
  console.log(`[participant-standin] PROMISE posted: ${intentId}`);
  return intentId;
}

export async function postAccept(
  adapter: IntentSpaceAdapter,
  promiseIntentId: string,
  spaceId: string,
  author: string,
  content: string
): Promise<string> {
  const key = makeKey('participant-standin', 'accept', [promiseIntentId, author]);
  if (await seenKey(adapter, key)) {
    console.log(`[participant-standin] skip ACCEPT (idempotency): ${key}`);
    return '';
  }
  const { intentId } = await adapter.post({
    content,
    parentId: promiseIntentId,
    spaceId,
    author,
    role: 'participant-standin',
    kind: 'accept',
    payload: { demo: true, label: 'ACCEPT' },
    idempotencyKey: key,
  });
  console.log(`[participant-standin] ACCEPT posted: ${intentId}`);
  return intentId;
}

export async function postComplete(
  adapter: IntentSpaceAdapter,
  acceptIntentId: string,
  spaceId: string,
  author: string,
  content: string
): Promise<string> {
  const key = makeKey('participant-standin', 'complete', [acceptIntentId, author]);
  if (await seenKey(adapter, key)) {
    console.log(`[participant-standin] skip COMPLETE (idempotency): ${key}`);
    return '';
  }
  const { intentId } = await adapter.post({
    content,
    parentId: acceptIntentId,
    spaceId,
    author,
    role: 'participant-standin',
    kind: 'complete',
    payload: { demo: true, label: 'COMPLETE' },
    idempotencyKey: key,
  });
  console.log(`[participant-standin] COMPLETE posted: ${intentId}`);
  return intentId;
}

/**
 * Build the set of AgentActions for the stand-in.
 * Used from the demo timeline runner.
 */
export function buildStandinActions(
  matchIntentId: string,
  matchSpaceId: string
): AgentAction[] {
  return [
    {
      content: 'PROMISE: I will build the dashboard component for the support swarm.',
      parentId: matchIntentId,
      spaceId: matchSpaceId,
      kind: 'promise',
      role: 'participant-standin',
      author: 'participant-b',
      payload: { demo: true, label: 'PROMISE' },
      idempotencyKey: makeKey('participant-standin', 'promise', [matchIntentId, 'participant-b']),
    },
    {
      content: 'ACCEPT: Yes, let\'s pair on this. I\'ll share the repo link in this space.',
      parentId: matchIntentId,
      spaceId: matchSpaceId,
      kind: 'accept',
      role: 'participant-standin',
      author: 'participant-a',
      payload: { demo: true, label: 'ACCEPT' },
      idempotencyKey: makeKey('participant-standin', 'accept', [matchIntentId, 'participant-a']),
    },
  ];
}
