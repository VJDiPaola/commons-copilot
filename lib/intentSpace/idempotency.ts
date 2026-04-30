import { createHash } from 'crypto';
import type { IntentSpaceAdapter } from './adapter';

/**
 * Build an idempotency key.
 *
 * Format: `${role}:${kind}:${sha1(canonicalSubjects)}`
 *
 * `subjects` is a list of intent IDs (or other stable identifiers) relevant
 * to this action. They are sorted and deduplicated before hashing so order
 * doesn't matter.
 *
 * Examples (from 01_BUILD_PLAN.md):
 *   matchmaker:match:sha1([a.id, b.id].sort().join('|'))
 *   scout:tag:sha1([intent.id, tag].join('|'))
 *   skeptic:critique:sha1([target.id])
 *   town-crier:summary:sha1([windowStart.toISOString()])
 *   narrator:pitch:sha1([spaceId, majorBeat])
 */
export function makeKey(role: string, kind: string, subjects: string[]): string {
  const canonical = [...new Set(subjects)].sort().join('|');
  const hash = createHash('sha1').update(canonical).digest('hex').slice(0, 16);
  return `${role}:${kind}:${hash}`;
}

/**
 * Returns true if the adapter already has a post with this idempotency key.
 * Call this before posting to avoid duplicate flood.
 */
export async function seenKey(
  adapter: IntentSpaceAdapter,
  key: string,
  spaceId?: string
): Promise<boolean> {
  const all = await adapter.getAll(spaceId);
  return all.some((i) => i.idempotencyKey === key);
}
