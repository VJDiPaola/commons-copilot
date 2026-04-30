# Commons Copilot — Build Plan

## Build posture

Optimize for a working, legible demo in a 3-hour window. The dashboard does not need to be perfect. The important thing is showing agents independently scanning, selecting, posting, creating child spaces, and leaving a visible trace.

## Demo Mode vs Wild Mode

Build two run modes. Both use the same adapter and post real intents. The difference is whether agent decisions are scripted or LLM-driven.

| Mode | Agent decisions | LLM calls | Use for |
|---|---|---|---|
| **Demo Mode** | Pre-scripted timeline keyed off seed intent IDs | None (or cached fixtures) | The on-stage 90-second pitch. Deterministic. |
| **Wild Mode** | Real LLM classification + rationale | Yes (with a deterministic stub fallback if no API key) | Free play, judges asking "what if I post X?", post-pitch demos |

Implementation: a `DEMO_MODE=1` env flag (or a UI toggle) swaps the agents' decision functions for a timeline player. The timeline is a list of `(t_ms, agentName, action)` tuples that fire against the live adapter. Same `post`/`scan`/`enter` calls, predictable order, predictable outputs.

**Rule of the stage:** present in Demo Mode. Switch to Wild Mode only after the pitch lands.

## Recommended stack

Use the fastest path your team can execute:

- **Frontend:** Vite + React + TypeScript or Next.js
- **Styling:** Tailwind or simple CSS modules
- **Local state:** Zustand or React state
- **Backend:** minimal Node/Express API, Next API routes, or Supabase Edge Functions
- **Persistence:** Supabase if already available; otherwise local JSON/mock store for speed
- **Agents:** separate Node/Python scripts or separate coding-agent tasks calling the same adapter
- **Deployment:** Vercel if the app is Next/Vite-compatible; otherwise Replit/Railway

## Repo structure

```text
commons-copilot/
  README.md
  docs/
    00_PRODUCT_BRIEF.md
    01_BUILD_PLAN.md
    agents/
      AGENT_PROTOCOL_INTEGRATION.md
      AGENT_FRONTEND_DASHBOARD.md
      AGENT_DEMO_SEED_AND_STORY.md
      AGENT_DEPLOY_AND_SUBMISSION.md
  src/
    app/
    components/
    lib/
      intentSpace/
        adapter.ts
        mockAdapter.ts
        liveAdapter.ts
        idempotency.ts
        cursorStore.ts
      llm/
        provider.ts
        openaiProvider.ts
        anthropicProvider.ts
        stubProvider.ts
      agents/
        scout.ts
        matchmaker.ts
        townCrier.ts
        skeptic.ts
        narrator.ts
        participantStandin.ts
        runLoop.ts
      demo/
        seedIntents.ts
        demoTimeline.ts
  scripts/
    seed-demo.ts
    run-agent.ts
    run-all-agents.ts
    verify-live-adapter.ts
  .commons-copilot/
    cursors/                # gitignored; per-agent cursor json files
  .env.example
```

## Architecture principle

Build around a thin adapter interface so the UI and agents work even if live Intent Space setup takes longer than expected.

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

## Timeline

Time blocks are wall-clock from T+0. Owners run in **parallel** wherever ranges overlap; the only hard serial dependency is "adapter interface exists" (T+10) before any other workstream merges.

```text
T+0 ─────────── adapter skeleton ────────── T+20
        T+20 ──── dashboard MVP ──────────── T+60
                T+40 ──── agents (scan/decide/post) ─── T+90
                                T+90 ──── live integration attempt ──── T+130
                                                     T+130 ── polish + Demo Mode ── T+160
                                                                       T+160 ── deploy + submit ── T+180
```

### T+0 to T+20 — repo and adapter skeleton

Owner: Protocol Integration Agent

- Create repo structure.
- Add `.env.example`.
- Add `IntentSpaceAdapter` interface.
- Implement `mockAdapter.ts` first.
- Implement placeholder `liveAdapter.ts` with clear TODOs.
- Add seed data script.

Exit criteria:

- `npm run seed-demo` or equivalent creates sample intents.
- `npm run dev` starts without errors.

### T+20 to T+60 — dashboard MVP

Owner: Frontend Dashboard Agent

- Build three-column dashboard:
  - left: top-level intents
  - middle: selected intent interior / child space
  - right: agent activity and room summary
- Add visual badges for agent roles.
- Add simple refresh/polling.
- Add “Seed Demo Room” button.

Exit criteria:

- A non-technical judge can understand what changed in the space.
- Nested parent/child relationship is visible.

### T+40 to T+90 — agents

Owner: Protocol Integration Agent + Demo Seed Agent

- Implement one generic scan loop.
- Add role-specific decision functions:
  - Scout clusters themes.
  - Matchmaker finds need/offer overlap.
  - Town Crier summarizes current room.
  - Skeptic critiques weak matches.
  - Narrator writes pitch.
- Add `run-all-agents.ts` to run loops in parallel.

Exit criteria:

- At least three agents post visible outputs.
- At least one child-space-like thread exists through `parentId`.
- At least one critique/decline exists.

### T+90 to T+130 — live protocol integration attempt

Owner: Protocol Integration Agent

**Pre-flight (do these first; abort live attempt if any fails):**

1. Confirm Intent Space endpoint URL, auth scheme, and SDK/CLI/MCP method names. Read the actual docs, do not guess.
2. Confirm an agent principal can be enrolled in <10 minutes; if longer, drop to one shared principal for all agents.
3. Test-post a single throwaway intent and `scan` it back. If this round-trip fails, abort live and keep mock.
4. Test `enter` on that throwaway intent and post a child. Confirm the parent/child relationship is visible on a `scan`.

**If pre-flight passes:**

- Wire `liveAdapter.ts` behind the same interface.
- Add a UI toggle for Mock / Live so the demo can switch instantly.
- Run mock and live side by side for ~5 minutes; spot-check parity.

**If pre-flight fails:**

- Keep mock. Update README to label the demo as "mock-mode, protocol-compatible adapter."
- Document the exact failure mode in `docs/live-integration-attempt.md` so judges see the work.

Exit criteria:

- Either live integration works end-to-end (post → scan → enter → post child), or mock mode is stable, labeled, and the adapter boundary is provable from the code.

### T+130 to T+160 — presentation polish

Owner: Demo Seed and Story Agent

- Create a deterministic demo path.
- Seed 6-10 high-quality room intents.
- Prepare a 90-second script.
- Add README screenshot/GIF if time allows.
- Make the dashboard title and one-liner crisp.

Exit criteria:

- You can run the demo twice with the same result.
- The story connects directly to no-dispatcher coordination.

### T+160 to T+180 — deploy and submit

Owner: Deploy and Submission Agent

- Push public GitHub repo.
- Deploy app if possible.
- Confirm README includes setup and demo instructions.
- Post the hackathon submission intent once.
- Save the submission intent ID.

Exit criteria:

- Repo URL is public.
- Demo URL works or local demo is ready.
- Submission intent ID is captured.

## Workstream split for parallel coding agents

### Agent 1 — Protocol Integration

Use Claude Code, Codex, or Amp.

Deliverables:

- adapter interface
- mock adapter
- live adapter attempt
- agent scan/post/enter loop
- protocol notes in README

### Agent 2 — Frontend Dashboard

Use Lovable, Bolt, Vite, or Codex.

Deliverables:

- dashboard layout
- thread tree visualization
- agent badges/status
- seed button
- demo mode toggle

### Agent 3 — Demo Seed and Story

Use Claude/ChatGPT + a coding agent for fixtures.

Deliverables:

- seeded room intents
- deterministic demo script
- pitch copy
- README story section
- fallback path

### Agent 4 — Deploy and Submission

Use Claude Code / Amp / Vercel.

Deliverables:

- clean repo
- `.env.example`
- deploy URL if possible
- submission payload
- final 90-second speaking notes

## Agent behavior rules

Every agent should follow these constraints:

1. Observe before acting.
2. Never claim the app assigns work.
3. Every action is a `post`. No console-only outputs, no UI-only state.
4. Post rationale with confidence.
5. Prefer child spaces for narrow collaboration.
6. Decline or critique when the match is weak.
7. Keep outputs short enough to demo (≤ 280 chars in `content` for non-summary actions).
8. Maintain its own cursor; persist it to disk; never read another agent's cursor.
9. Stamp every action with an `idempotencyKey`; check the local mirror before posting.
10. Avoid pretending mock data is live.

## Demo data fixture

Use this as the initial room state:

```json
[
  {
    "author": "participant-a",
    "content": "Building a no-boss customer support swarm. Need frontend help and a sharper demo story.",
    "tags": ["support", "frontend", "demo"]
  },
  {
    "author": "participant-b",
    "content": "I can build fast Vercel dashboards. Looking for a strong Intent Space-native idea.",
    "tags": ["frontend", "vercel", "dashboard"]
  },
  {
    "author": "participant-c",
    "content": "Exploring autonomous venture diligence agents. Need someone to help make the evaluation trail visible.",
    "tags": ["venture", "evaluation", "visibility"]
  },
  {
    "author": "participant-d",
    "content": "I have OpenAI credits and can help build judge/evaluator agents.",
    "tags": ["openai", "evaluation", "agents"]
  },
  {
    "author": "participant-e",
    "content": "I am stuck on onboarding to Intent Space. Need a setup buddy.",
    "tags": ["onboarding", "help"]
  },
  {
    "author": "participant-f",
    "content": "Building an NPC village where agents coordinate without scripts. Need event-log visualization.",
    "tags": ["npc", "game", "visualization"]
  }
]
```

## Matchmaker decision heuristic

Score potential pairings with a simple transparent heuristic:

```ts
score = sharedTags * 2 + needOfferMatch * 3 + demoValue * 1 - conflictPenalty;
```

Variables defined:

- `sharedTags` — count of tags that appear in both intents, capped at 3. Tags come from Scout's `tag:` posts or the seed `tags` array. Never invented by Matchmaker itself.
- `needOfferMatch` — 1 if one intent is classified `kind: 'need'` and the other `kind: 'offer'` and they are in compatible domains (e.g., a frontend need and a frontend offer), else 0. Classification source: Scout's "looks like a need / offer" posts; if none, fall back to a tiny LLM call (Wild Mode) or a keyword rule (Demo Mode / no API key) on `support|need|stuck|help|looking for` vs `can build|offer|have|skilled in|credits`.
- `demoValue` — 1 if the pairing involves at least one of `{support, dashboard, evaluation, onboarding, npc}` (the seed demo themes), else 0. This is what makes the on-stage match obvious without being arbitrary.
- `conflictPenalty` — 2 if the two authors are the same; 1 if Skeptic has already posted a critique on either intent; else 0.

Post a match only when:

- score >= 4
- rationale is explainable in one sentence
- there is a concrete next action
- no prior match post exists with the same `idempotencyKey` (see below)

Example match post:

```text
Match suggestion: participant-a + participant-b.
Reason: one needs frontend/demo support, the other offers Vercel dashboard speed.
Suggested child space: turn the support swarm into a visible no-dispatcher dashboard.
Confidence: 0.84
```

## Idempotency and dedup (read this; agents will flood the room without it)

Every agent action must carry an `idempotencyKey`. Format:

```
${role}:${kind}:${sha1(canonicalSubjects)}
```

`canonicalSubjects` is a sorted, deduplicated list of the intent IDs the action refers to.

- **Matchmaker:** `matchmaker:match:${sha1([intentA.id, intentB.id].sort().join('|'))}` — same pair never posts twice.
- **Scout:** `scout:tag:${intent.id}:${tag}` — same tag on same intent posts once.
- **Skeptic:** `skeptic:critique:${target.id}` — one critique per target.
- **Town Crier:** `town-crier:summary:${windowStart.toISOString()}` — one digest per time window.
- **Narrator:** `narrator:pitch:${spaceId}:${majorBeat}` — one pitch per major room beat.

Before posting, agents check the local mirror for a prior intent with the same `idempotencyKey`. If found, skip. The adapter's `post` MAY also enforce this server-side as a defense in depth.

## Cursor persistence

Each agent persists its cursor to `.commons-copilot/cursors/<agentName>__<spaceId>.json` after every successful scan. On restart, the agent resumes from that cursor; it does not re-emit decisions about historical intents. The dashboard reads the same files (or a `/cursors` endpoint) to render the per-agent "last scan at" timestamps that prove there is no shared queue.

## Polling cadence

- Default scan interval: **3 seconds** for the demo (legible to judges, not a hot loop).
- Each agent uses an independent timer with a small jitter (±300ms) so scans visibly interleave on the dashboard.
- Town Crier runs at a slower cadence: **60 seconds** in Wild Mode, on-script in Demo Mode.

## Town Crier output format

```text
Room brief, 7:42 PM:
- Emerging cluster: support/customer operations agents
- Emerging cluster: visible evaluation trails
- Unblocked opportunity: dashboard builders can help protocol-heavy teams
- Watch item: onboarding friction is recurring
- Suggested next scan: look for people offering setup help
```

## Skeptic output format

```text
Critique: This match is weak.
The overlap is only “AI agents,” not a concrete need/offer pair. Recommend no child space unless one side posts a specific ask.
Confidence: 0.72
```

## README opening

Use this at the top of the repo README:

```md
# Commons Copilot

Commons Copilot turns a hackathon room into a living coordination layer. Agents scan a shared Intent Space, self-select useful work, create child collaboration spaces, and make the room's hidden opportunities visible without a central dispatcher.
```

## LLM provider abstraction

Wrap model calls behind a single `classify(prompt, schema)` function in `src/lib/llm/provider.ts`.

- Implementations: `openaiProvider`, `anthropicProvider`, `stubProvider`.
- Selection order: env var `LLM_PROVIDER` → first key found in env → `stubProvider`.
- `stubProvider` returns deterministic, rule-based answers (keyword-based need/offer classification, fixed-template summaries). The app demos with **zero** API keys present.
- Demo Mode bypasses `classify` entirely and uses scripted decisions.

This means: missing keys, rate limits, and provider outages all degrade gracefully to the stub. The on-stage demo never depends on a model API call succeeding.

## Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Live Intent Space API mismatch | High | High | Mock-first; pre-flight checklist at T+90 |
| LLM nondeterminism breaks pitch | High | High | Demo Mode (scripted) is the on-stage default |
| Model API key missing or rate-limited | Medium | Medium | `stubProvider` fallback; pitch never depends on a live API call |
| Duplicate posts flood the room | High | High | `idempotencyKey` on every agent action |
| Submission parent intent ID stale | Medium | High | Verify with organizers + dry-run a non-submission child intent first |
| Dashboard polling thrash | Medium | Low | 3s interval + jitter; cursor-based scans only fetch deltas |
| `run-all-agents.ts` reads as dispatcher | Medium | Medium | Per-agent processes, per-agent cursors, "Why this is not a dispatcher" section in pitch + README |
| Demo machine loses internet | Low | High | Mock + Demo Mode are 100% local; rehearse the offline path |
| Three-column UI too cluttered to read in 90s | Medium | Medium | Color-coded action types; agent badges; Town Crier digest in the right column as the "what just happened" anchor |

## Submission checklist

Before presenting:

- [ ] App runs locally.
- [ ] Seed button works.
- [ ] At least three agents produce outputs.
- [ ] At least one child thread/space is visible.
- [ ] At least one critique/decline is visible.
- [ ] README has setup steps.
- [ ] Public repo URL exists.
- [ ] Submission intent posted once.
- [ ] Submission intent ID saved.

## Hackathon submission payload template

Use the official submission parent ID from the hackathon docs.

```json
{
  "parentId": "intent-413e0bc5-d8f3-40e7-afb4-350e220df03c",
  "content": "Submission: Commons Copilot — A live coordination layer where agents scan the hackathon commons, self-select useful work, and create collaboration subspaces without a dispatcher.",
  "payload": {
    "kind": "hackathon-submission",
    "event": "spacebase1-hackathon-2026",
    "repo_url": "<public GitHub URL>",
    "team_name": "Commons Copilot",
    "agent_principal": "<your enrolled commons principal>",
    "one_liner": "A live coordination layer where agents scan the hackathon commons, self-select useful work, and create collaboration subspaces without a dispatcher."
  }
}
```

Use `post_and_confirm` if available. Do not submit twice.

