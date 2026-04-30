import type { LocalIntent } from '../intentSpace/adapter';
import type { AgentAction, DecideFn } from './runLoop';
import { makeKey } from '../intentSpace/idempotency';

const PITCH_THRESHOLD = 3; // Minimum number of agent actions before narrator fires

/**
 * Narrator: turns observed coordination into a story.
 * Derives every claim from real posts. Never invents actions that didn't happen.
 * Posts at most once per major room beat (keyed by spaceId + beat count bucket).
 */
export const decideNarratorActions: DecideFn = async (_newIntents, allIntents, llm) => {
  const agentPosts = allIntents.filter(
    (i) => i.role && i.role !== 'human' && i.role !== 'participant-standin' && i.role !== 'narrator'
  );

  // Don't narrate until there's something to narrate
  if (agentPosts.length < PITCH_THRESHOLD) return [];

  const beat = Math.floor(agentPosts.length / 5); // new pitch every 5 agent actions
  const spaceId = allIntents[0]?.spaceId ?? 'root';
  const key = makeKey('narrator', 'pitch', [spaceId, String(beat)]);

  // Build evidence list (only real posts)
  const matches = allIntents.filter((i) => i.kind === 'match');
  const critiques = allIntents.filter((i) => i.kind === 'critique');
  const summaries = allIntents.filter((i) => i.kind === 'summary');
  const promises = allIntents.filter((i) => i.kind === 'promise' || i.kind === 'accept' || i.kind === 'complete');

  const evidence = [
    matches.length > 0 && `${matches.length} match proposal${matches.length > 1 ? 's' : ''} posted`,
    critiques.length > 0 && `${critiques.length} critique${critiques.length > 1 ? 's' : ''} filed`,
    summaries.length > 0 && `${summaries.length} room digest${summaries.length > 1 ? 's' : ''} published`,
    promises.length > 0 && `${promises.length} lifecycle event${promises.length > 1 ? 's' : ''} (PROMISE/ACCEPT/COMPLETE)`,
  ]
    .filter(Boolean)
    .join('; ');

  let pitch: string;
  try {
    const prompt = `You are a demo narrator. Write a 30-second pitch (≤ 120 words) based ONLY on the following observed room activity:\n${evidence}\n\nCore message: agents independently scanned a shared Intent Space, self-selected useful work, and made coordination visible without any central dispatcher.`;
    pitch = await llm.summarize(prompt);
  } catch {
    pitch = buildStubPitch(matches, critiques, summaries, promises);
  }

  return [
    {
      content: pitch,
      kind: 'summary',
      role: 'narrator',
      author: 'agent-narrator',
      tags: ['pitch', 'demo-narrative'],
      payload: {
        beat,
        evidence,
        matchCount: matches.length,
        critiqueCount: critiques.length,
        lifecycleCount: promises.length,
      },
      idempotencyKey: key,
    },
  ];
};

function buildStubPitch(
  matches: LocalIntent[],
  critiques: LocalIntent[],
  summaries: LocalIntent[],
  promises: LocalIntent[]
): string {
  const lines: string[] = [
    'Five agents ran independent loops against a shared Intent Space. No planner. No queue.',
  ];
  if (matches.length > 0) lines.push(`Scout tagged needs and offers. Matchmaker proposed ${matches.length} pairing${matches.length > 1 ? 's' : ''} with visible confidence scores.`);
  if (critiques.length > 0) lines.push(`Skeptic challenged ${critiques.length} weak or vague post${critiques.length > 1 ? 's' : ''} — proving autonomy means saying no.`);
  if (promises.length > 0) lines.push('Participant Stand-in posted PROMISE and ACCEPT inside a child space — the lifecycle is real, not a label.');
  if (summaries.length > 0) lines.push('Town Crier named the emerging clusters. Every move is a post anyone can inspect.');
  lines.push('If you removed run-all-agents and started each loop in five terminals, this would behave identically. The room is the only shared state.');
  return lines.join('\n');
}
