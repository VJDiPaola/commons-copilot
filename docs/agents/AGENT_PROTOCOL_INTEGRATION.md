# Sub-plan — Protocol Integration Agent

## Mission

Make Commons Copilot protocol-native enough to win: support `post`, `scan`, and `enter`; show independent agent cursors; and keep the Intent Space adapter cleanly separated from UI logic.

## Best tool

Use **Claude Code**, **Codex**, or **Amp**. This work is architecture-heavy and benefits from direct repo editing.

## Deliverables

- `src/lib/intentSpace/adapter.ts`
- `src/lib/intentSpace/mockAdapter.ts`
- `src/lib/intentSpace/liveAdapter.ts`
- `src/lib/intentSpace/idempotency.ts` — `makeKey(role, kind, subjects)` and `seenKey(adapter, key)`
- `src/lib/intentSpace/cursorStore.ts` — read/write `.commons-copilot/cursors/<agentName>__<spaceId>.json`
- `src/lib/llm/provider.ts` plus `openaiProvider.ts`, `anthropicProvider.ts`, `stubProvider.ts`
- `src/lib/agents/runLoop.ts`
- `scripts/run-agent.ts`
- `scripts/run-all-agents.ts` — supervises N independent loops; **does not route work**
- `scripts/verify-live-adapter.ts` — runs the pre-flight checklist and exits 0/1
- setup notes in `README.md`

## Build steps

1. Define the adapter interface.
2. Implement `mockAdapter` first with in-memory + JSON-file persistence (so the dashboard can read the same data on refresh).
3. Add `post`, `scan`, and `enter` semantics. `scan` must support `since: cursor` and return `nextCursor`.
4. Make every intent optionally contain children by `parentId`.
5. Implement `cursorStore` (file-backed, per `agentName + spaceId`).
6. Implement `idempotency.makeKey` and a check-before-post helper.
7. Implement `llm/provider.ts` with the three providers and selection order (env → key sniff → stub).
8. Add a generic agent scan loop:
   - load cursor from disk
   - scan space since cursor
   - decide whether to act (role-specific)
   - compute `idempotencyKey`; skip if already posted
   - post output if relevant
   - update cursor; persist to disk
9. Implement role hooks:
   - `decideScoutActions` (per-intent tags)
   - `decideMatchmakerActions` (pairwise scoring)
   - `decideTownCrierActions` (windowed digest)
   - `decideSkepticActions` (target-specific critique)
   - `decideNarratorActions` (post-hoc story)
10. Implement `participantStandin.ts` — Demo Mode only; posts `PROMISE`/`ACCEPT`/`COMPLETE` from scripted timeline.
11. Run pre-flight (`scripts/verify-live-adapter.ts`) before attempting live integration. If it fails, ship mock.
12. Attempt live Intent Space integration only after mock loop works end-to-end.

## Live adapter pre-flight checklist

`scripts/verify-live-adapter.ts` should fail fast if any of these don't pass. Run it before T+90 and again before the final demo.

1. Endpoint reachable from this machine (curl or equivalent, with auth header).
2. `post` returns an `intentId` we can scan back.
3. `scan` since a cursor returns only newer items.
4. `enter` on a posted intent returns a child `spaceId`; posting in that child space succeeds and shows up under the parent's children.
5. Auth/principal works for at least one agent identity. (If only one principal is available, document the constraint and use it for all agents.)
6. Round-trip latency < 2s; if higher, increase polling interval.

## Idempotency and cursor persistence

See `01_BUILD_PLAN.md` → "Idempotency and dedup" and "Cursor persistence". This sub-plan owns the implementation. Two specific behaviors to verify:

- Restarting an agent does not produce duplicate posts about historical intents.
- Two agents started a few seconds apart end up with different `lastScanAt` timestamps, visibly distinct on the dashboard.

## Adapter target

```ts
export type IntentSpaceAdapter = {
  post(input: {
    content: string;
    parentId?: string;
    payload?: Record<string, unknown>;
  }): Promise<{ intentId: string }>;

  scan(input: {
    spaceId: string;
    since?: string;
  }): Promise<{ intents: LocalIntent[]; nextCursor?: string }>;

  enter(input: {
    intentId: string;
  }): Promise<{ spaceId: string; parentIntentId: string }>;
};
```

## Acceptance tests

- A seed intent can be posted.
- A child intent can be posted under a parent.
- An agent can scan only new items after its cursor.
- Cursor persists across process restart (verified by killing and restarting an agent).
- Matchmaker can post one match intent.
- Matchmaker invoked twice on the same room state produces zero duplicate matches (idempotency working).
- Skeptic can post one critique or decline.
- Participant Stand-in can post `PROMISE` and `ACCEPT` inside a Matchmaker-created child space.
- App boots and demos with **no** model API keys present (stub provider working).
- UI can consume the same adapter output (mock and live, if live works).

## Do not do

- Do not build a central task router.
- Do not hardcode one agent assigning tasks to others.
- Do not let the UI become the source of truth.
- Do not block the demo on live integration if mock adapter works.

