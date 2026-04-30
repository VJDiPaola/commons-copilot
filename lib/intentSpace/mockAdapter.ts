import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import type { IntentSpaceAdapter, LocalIntent, AgentRole, IntentKind } from './adapter';

const STORE_DIR = path.join(process.cwd(), '.commons-copilot');
const STORE_FILE = path.join(STORE_DIR, 'store.json');

// ─── Persistent store ─────────────────────────────────────────────────────────

function ensureDir() {
  if (!fs.existsSync(STORE_DIR)) fs.mkdirSync(STORE_DIR, { recursive: true });
}

function loadStore(): LocalIntent[] {
  try {
    ensureDir();
    if (!fs.existsSync(STORE_FILE)) return [];
    return JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as LocalIntent[];
  } catch {
    return [];
  }
}

function saveStore(intents: LocalIntent[]) {
  ensureDir();
  fs.writeFileSync(STORE_FILE, JSON.stringify(intents, null, 2));
}

// ─── In-memory mirror (singleton per process) ─────────────────────────────────

let _cache: LocalIntent[] | null = null;

function getCache(): LocalIntent[] {
  if (_cache === null) _cache = loadStore();
  return _cache;
}

function flush() {
  if (_cache !== null) saveStore(_cache);
}

// ─── Space registry (intentId → spaceId) ────────────────────────────────────

const spaceRegistry = new Map<string, string>();

function getOrCreateSpace(intentId: string): string {
  if (spaceRegistry.has(intentId)) return spaceRegistry.get(intentId)!;
  const spaceId = `space-${intentId}`;
  spaceRegistry.set(intentId, spaceId);
  return spaceId;
}

// ─── Root space id ─────────────────────────────────────────────────────────────

export const ROOT_SPACE_ID = 'root';

// ─── Adapter implementation ────────────────────────────────────────────────────

export function createMockAdapter(): IntentSpaceAdapter {
  return {
    async post(input) {
      const cache = getCache();
      const id = `intent-${createHash('sha1')
        .update(`${Date.now()}-${Math.random()}`)
        .digest('hex')
        .slice(0, 12)}`;
      const intent: LocalIntent = {
        id,
        parentId: input.parentId,
        spaceId: input.spaceId ?? ROOT_SPACE_ID,
        author: input.author ?? 'unknown',
        role: input.role as AgentRole | undefined,
        kind: (input.kind ?? 'intent') as IntentKind,
        content: input.content,
        tags: input.tags,
        payload: input.payload,
        idempotencyKey: input.idempotencyKey,
        createdAt: new Date().toISOString(),
      };
      cache.push(intent);
      flush();
      return { intentId: id };
    },

    async scan({ spaceId, since }) {
      const cache = getCache();
      const inSpace = cache.filter((i) => i.spaceId === spaceId);
      let intents: LocalIntent[];
      if (since) {
        const sinceTime = new Date(since).getTime();
        intents = inSpace.filter((i) => new Date(i.createdAt).getTime() > sinceTime);
      } else {
        intents = inSpace;
      }
      const nextCursor =
        intents.length > 0 ? intents[intents.length - 1].createdAt : since;
      return { intents, nextCursor };
    },

    async enter({ intentId }) {
      const spaceId = getOrCreateSpace(intentId);
      return { spaceId, parentIntentId: intentId };
    },

    async getAll(spaceId?: string) {
      const cache = getCache();
      return spaceId ? cache.filter((i) => i.spaceId === spaceId) : cache;
    },

    async reset() {
      _cache = [];
      flush();
      spaceRegistry.clear();
    },
  };
}

// ─── Singleton for server-side use ────────────────────────────────────────────

let _adapter: IntentSpaceAdapter | null = null;
export function getMockAdapter(): IntentSpaceAdapter {
  if (!_adapter) _adapter = createMockAdapter();
  return _adapter;
}
