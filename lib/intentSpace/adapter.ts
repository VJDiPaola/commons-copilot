// ─── Shared types ────────────────────────────────────────────────────────────

export type IntentKind =
  | 'intent'
  | 'promise'
  | 'accept'
  | 'complete'
  | 'decline'
  | 'assess'
  | 'summary'
  | 'match'
  | 'critique'
  | 'tag';

export type AgentRole =
  | 'human'
  | 'scout'
  | 'matchmaker'
  | 'town-crier'
  | 'skeptic'
  | 'narrator'
  | 'participant-standin';

export type LocalIntent = {
  id: string;
  parentId?: string;
  spaceId?: string; // which space this intent lives in (root space or child)
  author: string;
  role?: AgentRole;
  kind: IntentKind;
  content: string;
  tags?: string[];
  payload?: Record<string, unknown>;
  /** Stable hash so the same agent decision posted twice is recognised as a duplicate.
   *  Format: `${role}:${kind}:${sha1(canonicalSubjects)}` */
  idempotencyKey?: string;
  createdAt: string;
};

export type AgentCursor = {
  agentName: string;
  spaceId: string;
  cursor?: string;
  lastScanAt?: string;
  lastActionAt?: string;
  status: 'idle' | 'scanning' | 'posting' | 'error';
};

// ─── Adapter interface ───────────────────────────────────────────────────────

export type IntentSpaceAdapter = {
  post(input: {
    content: string;
    parentId?: string;
    spaceId?: string;
    author?: string;
    role?: AgentRole;
    kind?: IntentKind;
    tags?: string[];
    payload?: Record<string, unknown>;
    idempotencyKey?: string;
  }): Promise<{ intentId: string }>;

  scan(input: {
    spaceId: string;
    since?: string;
  }): Promise<{ intents: LocalIntent[]; nextCursor?: string }>;

  enter(input: {
    intentId: string;
  }): Promise<{ spaceId: string; parentIntentId: string }>;

  /** Returns all intents currently in the mirror (for idempotency checks). */
  getAll(spaceId?: string): Promise<LocalIntent[]>;

  /** Clear all state (demo reset). */
  reset(): Promise<void>;
};
