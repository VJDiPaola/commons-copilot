import type { IntentSpaceAdapter, LocalIntent } from '../intentSpace/adapter';
import { readCursor, writeCursor } from '../intentSpace/cursorStore';
import { seenKey } from '../intentSpace/idempotency';
import { getProvider } from '../llm/provider';

export type AgentAction = {
  content: string;
  parentId?: string;
  spaceId?: string;
  kind: LocalIntent['kind'];
  role: LocalIntent['role'];
  author: string;
  tags?: string[];
  payload?: Record<string, unknown>;
  idempotencyKey: string;
};

export type DecideFn = (
  intents: LocalIntent[],
  allIntents: LocalIntent[],
  llm: ReturnType<typeof getProvider>
) => Promise<AgentAction[]>;

export type RunLoopOptions = {
  agentName: string;
  spaceId: string;
  adapter: IntentSpaceAdapter;
  decide: DecideFn;
  /** Polling interval in ms (default 3000 ± jitter) */
  intervalMs?: number;
  /** Jitter in ms added/subtracted randomly (default 300) */
  jitterMs?: number;
  onAction?: (action: AgentAction) => void;
};

/**
 * Run one agent loop iteration:
 * 1. Load cursor from disk
 * 2. Scan space since cursor
 * 3. Call role-specific decide function
 * 4. For each proposed action, check idempotency key → skip if seen
 * 5. Post and persist cursor
 *
 * Each agent owns its cursor. Nothing is shared with other agents.
 */
export async function runOnce(opts: RunLoopOptions): Promise<void> {
  const { agentName, spaceId, adapter } = opts;
  const llm = getProvider();

  // 1. Load cursor
  const cursorData = readCursor(agentName, spaceId);
  writeCursor({ ...cursorData, status: 'scanning', lastScanAt: new Date().toISOString() });

  // 2. Scan since cursor
  const { intents: newIntents, nextCursor } = await adapter.scan({
    spaceId,
    since: cursorData.cursor,
  });

  // 3. Get all intents for context (idempotency, matchmaking)
  const allIntents = await adapter.getAll(spaceId);

  // 4. Decide
  writeCursor({ ...cursorData, status: 'scanning', lastScanAt: new Date().toISOString() });
  let actions: AgentAction[] = [];
  try {
    actions = await opts.decide(newIntents, allIntents, llm);
  } catch (err) {
    console.error(`[${agentName}] decide error:`, err);
    writeCursor({ ...cursorData, cursor: nextCursor, status: 'error', lastScanAt: new Date().toISOString() });
    return;
  }

  // 5. Post (with idempotency check)
  if (actions.length > 0) {
    writeCursor({ ...cursorData, status: 'posting' });
  }

  for (const action of actions) {
    const alreadySeen = await seenKey(adapter, action.idempotencyKey);
    if (alreadySeen) {
      console.log(`[${agentName}] skip (idempotency): ${action.idempotencyKey}`);
      continue;
    }
    try {
      await adapter.post({
        content: action.content,
        parentId: action.parentId,
        spaceId: action.spaceId ?? spaceId,
        author: action.author,
        role: action.role,
        kind: action.kind,
        tags: action.tags,
        payload: action.payload,
        idempotencyKey: action.idempotencyKey,
      });
      console.log(`[${agentName}] posted: ${action.kind} – ${action.content.slice(0, 60)}`);
      opts.onAction?.(action);
    } catch (err) {
      console.error(`[${agentName}] post error:`, err);
    }
  }

  // 6. Persist cursor
  writeCursor({
    agentName,
    spaceId,
    cursor: nextCursor ?? cursorData.cursor,
    lastScanAt: new Date().toISOString(),
    lastActionAt: actions.length > 0 ? new Date().toISOString() : cursorData.lastActionAt,
    status: 'idle',
  });
}

/**
 * Start a continuous agent loop. Returns a stop function.
 * Each agent uses its own independent timer — the runner is a supervisor, not a router.
 */
export function startLoop(opts: RunLoopOptions): () => void {
  const baseInterval = opts.intervalMs ?? 3000;
  const jitter = opts.jitterMs ?? 300;
  let stopped = false;

  async function tick() {
    if (stopped) return;
    try {
      await runOnce(opts);
    } catch (err) {
      console.error(`[${opts.agentName}] loop error:`, err);
    }
    if (!stopped) {
      const delay = baseInterval + (Math.random() * 2 - 1) * jitter;
      setTimeout(tick, delay);
    }
  }

  // Stagger initial start so agents don't all scan at t=0
  const initialDelay = Math.random() * jitter * 2;
  setTimeout(tick, initialDelay);

  return () => {
    stopped = true;
  };
}
