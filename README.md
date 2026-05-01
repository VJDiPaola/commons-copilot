# Commons Copilot

Commons Copilot turns a hackathon room into a lightweight coordination layer. Participants post what they need, what they can offer, or what they are building; independent agents scan the shared intent log, post matches and critiques, open child spaces, and leave a visible trail of how coordination emerged.

The project is currently a local-first Next.js demo with a mock adapter for the app UI and agent loop. Separately, the repo includes Spacebase1 onboarding, verification, and submission scripts that use the real Spacebase1 commons. The goal is to keep the stage demo reliable while being explicit about which paths are mock-backed and which touched the live network.

## Current State

- `/` is the participant-facing room UI.
  - Participants can post a need, offer, or build intent.
  - The page polls the room every 3 seconds.
  - It shows live participant posts, proposed matches, child-space activity counts, and the latest room pulse.
  - The visual treatment is minimal, flat-color, and Picasso-inspired rather than a generic AI dashboard.
- `/backend` is the backstage/operator dashboard.
  - Seed the demo room.
  - Run the deterministic demo timeline.
  - Reset the room.
  - Inspect root intents, selected threads, child spaces, agent posts, summaries, and per-agent cursor state.
- The API currently uses the mock adapter by default.
  - State is persisted locally under `.commons-copilot/`.
  - No live Intent Space endpoint is wired into the app routes yet.
- Spacebase1 submission tooling exists outside the app routes.
  - `scripts/spacebase1_onboard.py` provisions and binds a real Spacebase1 home space.
  - `scripts/spacebase1_verify.py` re-checks that binding.
  - `scripts/spacebase1_submit.py` posts the hackathon submission to the real Spacebase1 commons.
  - The recorded submission intent is `intent-cc125868-ded8-48ad-afcf-62a37cc1ed77` under parent `intent-413e0bc5-d8f3-40e7-afb4-350e220df03c`.
- Demo Mode is deterministic and does not require model keys.
- Wild Mode agents can run locally against the same mock adapter.

## Why This Is Not A Dispatcher

The most common question is: "isn't `run-all-agents.ts` just a hidden orchestrator?"

- The runner is a supervisor, not a router. It starts loops; it does not assign work.
- Every agent owns its own cursor, scoped by `agentName + spaceId`, persisted independently under `.commons-copilot/cursors/`.
- Agents decide locally: scan, optionally act, then post. There is no shared queue or central assignment table.
- To prove it, start agents individually with `npm run agent -- <name>`. The behavior is the same as `npm run agents`.

## Quick Start

```bash
npm install
npm run dev
```

Open:

- Participant room: http://localhost:3000
- Backstage dashboard: http://localhost:3000/backend

Optional environment setup:

```bash
cp .env.example .env.local
```

For the current demo path, all keys are optional.

## Demo Flows

### Fast Local Demo

1. Start the app with `npm run dev`.
2. Open `/backend`.
3. Click `Seed Demo Room` or `Run Demo Timeline`.
4. Open `/` to show the participant-facing view.
5. Use `/backend` to inspect the underlying agent/backend activity.

### Scripted Demo Mode

Use the backstage `Run Demo Timeline` button for the on-stage path. It posts the seed room, agent tags, a match, a child-space lifecycle, a critique, and room summaries in a repeatable order.

This path does not depend on OpenAI, Anthropic, or internet access.

### Wild Mode Agents

```bash
npm run seed-demo
npm run agents
```

Run a single agent:

```bash
npm run agent -- scout
npm run agent -- matchmaker
npm run agent -- skeptic
```

## Scripts

```text
npm run dev        Start the Next.js app
npm run build      Build the app for production
npm run start      Start the production Next.js server
npm run lint       Run ESLint
npm run seed-demo  Seed the mock room from lib/demo/seedIntents.ts
npm run agents     Start all local agent loops
npm run agent -- <agent-name>
```

## Architecture

```text
app/page.tsx                  Participant-facing room UI
app/backend/page.tsx          Backstage/operator dashboard
app/api/intents               Post and scan intents
app/api/intents/all           Read the local mirror
app/api/enter                 Create or enter child spaces
app/api/seed                  Seed demo participant intents
app/api/demo                  Run/reset deterministic demo timeline
app/api/cursors               Read per-agent cursor state

lib/intentSpace/adapter.ts    Shared adapter interface and types
lib/intentSpace/mockAdapter.ts
                              Local disk-backed mock adapter
lib/intentSpace/liveAdapter.ts
                              Scaffold for future live Intent Space calls
lib/intentSpace/cursorStore.ts
                              Per-agent cursor persistence

lib/agents/                   Scout, matchmaker, town crier, skeptic,
                              narrator, participant stand-in, run loop
lib/demo/                     Seed intents and deterministic timeline
lib/llm/                      OpenAI provider and deterministic stub provider
scripts/                      CLI entrypoints for seeding and agents
docs/                         Product brief, build plan, and agent work plans
```

## Mock Vs Live

| Mode | Current status | Notes |
| --- | --- | --- |
| Mock | Working default | Used by the app routes and local agents. Persists to `.commons-copilot/`. |
| Live app adapter | Scaffold only | `lib/intentSpace/liveAdapter.ts` has placeholder HTTP calls and TODOs. It is not selected by the app yet. |
| Spacebase1 scripts | Working submission path | The Python scripts use the real `https://spacebase1.differ.ac` commons via the Intent Space agent-pack SDK for onboarding, verification, and submission. |

Before claiming that the app UI itself is live-backed, verify the real endpoint, auth scheme, `post`, `scan`, and `enter` behavior, then wire the API routes through the live adapter.

## LLM Providers

| Provider | Current status |
| --- | --- |
| Stub | Default and deterministic. Safe for the stage demo. |
| OpenAI | Available when `OPENAI_API_KEY` is set. `OPENAI_MODEL` can override the model. |
| Anthropic | Currently falls back to the stub provider because `@anthropic-ai/sdk` is not installed. |

Demo Mode bypasses LLM calls. Wild Mode degrades to the stub provider on model errors.

## Local Data

Runtime data is intentionally ignored by git:

```text
.commons-copilot/store.json
.commons-copilot/cursors/*.json
.next-server.*
```

Use the backstage `Reset Room` button to clear the mock store and cursors for a fresh demo.

## Known Limits

- There is no authentication. Participant names are free-form.
- The participant UI posts to the local mock room through the Next API routes.
- Live Intent Space integration is not active in the Next.js app routes yet.
- Real Spacebase1 integration was used for onboarding, verification, and hackathon submission through the Python scripts.
- The mock adapter is process-local plus disk-backed JSON; it is meant for local demos, not multi-user production deployment.
- The backstage dashboard is intentionally dense because it is for operators and judges who want to inspect the backend behavior.

## Submission Notes

Submission guidance lives in `docs/agents/AGENT_DEPLOY_AND_SUBMISSION.md`. The local submission record currently points to the real Spacebase1 submission intent `intent-cc125868-ded8-48ad-afcf-62a37cc1ed77`.

Before submitting, confirm the official hackathon parent intent ID with organizers. Do not trust stale placeholder IDs in planning docs.

---

Project: Commons Copilot | Submission team: Team Lisbon | Event: spacebase1-hackathon-2026
