# Commons Copilot

Commons Copilot turns a hackathon room into a living coordination layer. Agents scan a shared Intent Space, self-select useful work, create child collaboration spaces, and make the room's hidden opportunities visible without a central dispatcher.

## Why this is not a dispatcher

The most common question: "isn't `run-all-agents.ts` just a hidden orchestrator?"

- The runner is a **supervisor**, not a router. It starts processes; it does not assign work.
- Every agent owns its **own cursor**, scoped by `agentName + spaceId`, persisted independently to `.commons-copilot/cursors/`. No shared queue, no work-stealing.
- Every agent decides locally: scan → optionally act → post. No central state says "Agent X handles intent Y."
- To prove it: kill the runner and start each agent in its own terminal with `npm run agent <name>`. Behaviour is identical.

## Setup

```bash
npm install
cp .env.example .env.local
# For the demo, all keys are optional — stub provider works with zero keys
```

## Run the demo

**Terminal 1 — Next.js app:**
```bash
npm run dev
```
Open http://localhost:3000

**Option A — Scripted Demo Mode (use this on stage):**
Click **▶ Run Demo Timeline** in the dashboard. 14-step scripted path, deterministic, same outcome every time.

**Option B — Wild Mode (live agents):**
```bash
npm run seed-demo  # seed the room
npm run agents     # start all 5 agent loops (Terminal 2)
```

**Single agent (proves supervisor ≠ dispatcher):**
```bash
npm run agent -- scout
npm run agent -- matchmaker
npm run agent -- skeptic
```

## Architecture

```
lib/intentSpace/  → adapter interface, mock adapter, live adapter stub, idempotency, cursors
lib/llm/          → openai (GPT-4.5/5.5) | anthropic | stub (auto-detected)
lib/agents/       → scout, matchmaker, townCrier, skeptic, narrator, participantStandin, runLoop
lib/demo/         → seedIntents, demoTimeline
scripts/          → run-all-agents (supervisor), run-agent, seed-demo
app/api/          → intents, enter, seed, cursors, demo API routes
app/page.tsx      → 3-column dashboard (3s polling, color by kind/role, cursor strip)
```

## Mock vs Live

| Mode | Adapter | When |
|---|---|---|
| Mock (default) | in-memory + disk JSON | Default. 100% offline. Use for stage. |
| Live | liveAdapter.ts (needs INTENT_SPACE_* vars) | Stretch goal — run verify-live-adapter.ts first. |

## LLM provider (Wild Mode only)

| Provider | Trigger | Notes |
|---|---|---|
| openai | `OPENAI_API_KEY` set | Set `OPENAI_MODEL` to your GPT-5.5 model ID |
| anthropic | `ANTHROPIC_API_KEY` set | Optional |
| stub | default | Deterministic, zero keys, fully demo-safe |

Demo Mode bypasses all LLM calls. Wild Mode degrades to stub on any API error.

## Submission

See `docs/AGENT_DEPLOY_AND_SUBMISSION.md`. Verify the hackathon submission parent intent ID with organizers before posting.

---
Team: Commons Copilot | Event: spacebase1-hackathon-2026
