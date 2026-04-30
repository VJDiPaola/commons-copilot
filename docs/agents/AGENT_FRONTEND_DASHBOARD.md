# Sub-plan — Frontend Dashboard Agent

## Mission

Build the visible proof. Judges should understand, in seconds, that agents are independently observing a shared space and creating nested coordination.

## Best tool

Use **Lovable**, **Bolt**, **Vite + Codex**, or **Claude Code**. This is UI-speed work.

## Deliverables

- dashboard home page
- thread tree component
- agent status component
- room summary component
- seed demo button
- selected intent interior panel

## Layout

Use a three-column interface.

```text
┌────────────────────┬────────────────────────┬────────────────────┐
│ Room Commons       │ Selected Intent Space   │ Agent Activity      │
│ top-level intents  │ child posts / promises  │ scans + summaries   │
│ clusters           │ match rationale         │ latest actions      │
└────────────────────┴────────────────────────┴────────────────────┘
```

## Key visual elements

### Intent cards

Each card should show:

- author / agent role
- content
- tags
- child count
- timestamp
- action type badge

### Agent badges

Use distinct labels:

- Scout
- Matchmaker
- Town Crier
- Skeptic
- Narrator
- Human

### Thread tree

Show nesting clearly:

```text
Intent: Need frontend help
  └─ Matchmaker: Suggested match
      └─ Scout: Theme overlap
      └─ Skeptic: Match is strong because need/offer is concrete
      └─ PROMISE: participant-b can help with dashboard
```

## Required interactions

- Click a top-level intent to enter/show its child space.
- Click "Seed Demo Room" to populate sample intents.
- Click "Run Agents Once" if continuous loops are not ready.
- Toggle "Mock / Live" if live adapter is implemented.
- Toggle "Demo Mode / Wild Mode" — Demo Mode plays the scripted timeline; Wild Mode runs live agent loops.
- "Reset Room" — clears mock data and cursors so the demo can run again cleanly.

## Polling and refresh

- Poll the adapter every **3 seconds** for new intents (cursor-based; only fetch deltas).
- When a new intent appears, animate it in (fade or slide-in, ≤ 200ms) so judges visually catch the arrival.
- Poll the cursor store every **3 seconds** to update each agent's "last scan at" timestamp in the right column. This is what proves there is no shared queue.

## Visual rules that earn the protocol-native criterion

- **Color-code by `kind`:** intent (neutral), match (green), critique/decline (red), summary (blue), tag (gray), promise/accept/complete (purple).
- **Color-code by `role`:** human (white), scout (cyan), matchmaker (green), town-crier (blue), skeptic (red), narrator (purple), participant-standin (yellow with a "demo" badge).
- **Confidence rendering:** any post with `payload.confidence` shows a small confidence pill (e.g., `0.84`) next to the role badge. Confidence < 0.6 renders muted.
- **Per-agent cursor strip** in the right column: a row per agent showing `lastScanAt`, current cursor (truncated), status, and last action time. Each agent's row updates independently — judges can watch them tick at different times. This is the visual proof that `run-all-agents` is a supervisor, not a router.
- **Idempotency feedback:** if Matchmaker tries to repost a duplicate match (Wild Mode), show a small "skipped: idempotency" toast. Demonstrates the system is not dumb.

## Style direction

Keep it simple but premium:

- dark background or clean light dashboard
- strong typography
- visible agent color/badge system
- avoid clutter
- prioritize readable event logs over decorative visuals

## Acceptance tests

- Dashboard loads with sample data.
- Parent/child relationships are obvious at a glance.
- Agent role badges are visible.
- Per-agent cursor strip updates with staggered `lastScanAt` timestamps.
- New agent actions appear within ~3s without manual refresh.
- Color coding by `kind` and `role` is consistent across all three columns.
- Confidence pills render on match/critique posts.
- Demo Mode toggle triggers the scripted timeline visibly.
- Demo can be followed without explaining every detail (test on a non-team-member if possible).

## Do not do

- Do not build complex auth.
- Do not add charts before the thread tree works.
- Do not chase animation if polling/thread visibility is broken.
- Do not hide the reasoning trail.

