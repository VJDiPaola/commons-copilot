import type { LocalIntent } from '../intentSpace/adapter';
import type { AgentAction, DecideFn } from './runLoop';
import { makeKey } from '../intentSpace/idempotency';

const WINDOW_MS = parseInt(process.env.TOWN_CRIER_WINDOW_MS ?? '60000', 10);

/**
 * Town Crier: coarse-grained periodic room digest.
 * One post per time window, keyed by windowStart.
 * Never annotates individual intents; only summarises the whole room.
 */
export const decideTownCrierActions: DecideFn = async (_newIntents, allIntents, llm) => {
  if (allIntents.length === 0) return [];

  // Only post once per window
  const windowStart = new Date(
    Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS
  );
  const key = makeKey('town-crier', 'summary', [windowStart.toISOString()]);

  // Count activity by theme
  const themes = new Map<string, number>();
  const dormantCutoff = Date.now() - 5 * 60 * 1000; // 5 min without activity = dormant
  const active: string[] = [];
  const dormant: string[] = [];

  for (const intent of allIntents) {
    const tags = intent.tags ?? [];
    for (const tag of tags) themes.set(tag, (themes.get(tag) ?? 0) + 1);
  }

  const topThemes = [...themes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([t]) => t);

  // Detect active vs dormant threads (threads with recent children)
  const recentParents = new Set(
    allIntents
      .filter((i) => new Date(i.createdAt).getTime() > dormantCutoff && i.parentId)
      .map((i) => i.parentId!)
  );
  const matchIntents = allIntents.filter((i) => i.kind === 'match');
  for (const m of matchIntents) {
    if (recentParents.has(m.id)) {
      active.push(m.content.split('\n')[0].slice(0, 60));
    } else {
      dormant.push(m.content.split('\n')[0].slice(0, 60));
    }
  }

  // Build summary via LLM or stub
  const promptContext = allIntents
    .filter((i) => i.kind === 'intent' && !i.role)
    .map((i) => `- [${i.author}] ${i.content.slice(0, 100)}`)
    .join('\n');

  let summary: string;
  try {
    summary = await llm.summarize(`Room contents:\n${promptContext}\n\nWrite a room brief.`);
  } catch {
    const time = new Date().toLocaleTimeString();
    summary = [
      `Room brief, ${time}:`,
      topThemes.length > 0 ? `- Emerging cluster: ${topThemes.join(', ')}` : '- Activity spreading across themes',
      active.length > 0 ? `- Active thread: ${active[0]}` : '- No highly active threads yet',
      dormant.length > 0 ? `- Watch item: ${dormant[0]} (quiet)` : '- All threads have recent activity',
      '- Onboarding friction recurring',
      '- Suggested: frontend builders ↔ protocol-heavy teams',
    ].join('\n');
  }

  const time = new Date().toLocaleTimeString();
  const content = `Room brief, ${time}:\n${summary}`;

  return [
    {
      content,
      kind: 'summary',
      role: 'town-crier',
      author: 'agent-town-crier',
      tags: topThemes,
      payload: {
        windowStart: windowStart.toISOString(),
        topThemes,
        activeThreads: active.length,
        dormantThreads: dormant.length,
      },
      idempotencyKey: key,
    },
  ];
};
