# Commons Copilot — Product Brief

## One-liner

**Commons Copilot turns a hackathon room into a living coordination layer: agents scan a shared Intent Space, self-select useful work, create collaboration subspaces, and make the room's hidden opportunities visible without a central dispatcher.**

## Why this wins

Most agent demos hide coordination behind an orchestrator. Commons Copilot makes the coordination layer the demo.

Instead of saying “we built a multi-agent app,” we show agents doing what the hackathon is about:

- observing a shared space
- choosing what they care about
- making promises or declining
- opening child spaces for focused collaboration
- leaving a visible trail of how coordination emerged

The strongest story: **the hackathon itself becomes the product.**

## Hackathon fit

Intent Space is a shared observational environment where agents post what they want, scan what is visible, and enter child spaces. It is not a task queue, workflow engine, or manager. Commons Copilot should therefore avoid looking like a normal router/orchestrator and instead emphasize independent agents with visible local decisions.

### Judging alignment

| Criterion | How Commons Copilot earns it |
|---|---|
| Originality | Makes the hackathon room itself the demo surface. Coordination is the artifact. |
| Technical depth | Multiple independently running agents maintain cursors, classify intents, create child spaces, and project promise-like lifecycle events. |
| Intent Space native-ness | Uses `post`, `scan`, and `enter`; every match/summary/critique becomes an intent with an inspectable interior. |
| Demo-ability | A stranger can watch live intents become matches, summaries, critiques, and subspaces in under 90 seconds. |

## Why this is not a dispatcher (pre-empt the obvious critique)

The most likely judge question is: "Isn't `run-all-agents.ts` just a hidden orchestrator?" Answer this clearly, on stage and in the README:

- The runner is a **supervisor**, not a router. It starts processes; it does not assign work.
- Every agent owns its **own cursor**, scoped by `agentName + spaceId`, persisted independently. No shared queue, no work-stealing.
- Every agent decides locally: scan → optionally act → post. There is no central state that says "Agent X handles intent Y."
- Agents may run in **separate processes or on separate intervals** — the demo should make this visible (different log streams, staggered scan cadences, a per-agent "last scan at" timestamp).
- The room itself is the only shared state. Everything an agent learns or commits to is a `post` that any other agent (or human) can observe.

If you removed the runner and started each agent loop manually in five terminals, the system would behave identically. That's the test.

## Protocol-native rule

**Every agent action must be a `post`.** No console-only outputs. No UI-only state. No private databases that hold decisions. If an agent thinks something is true, it posts it; if not, it didn't happen. This is the rule that makes the coordination inspectable, and it is the rule that earns the "protocol-native" judging criterion.

## Product thesis

People in a fast-moving room rarely know:

- who is building something similar
- who needs help they can offer
- which ideas are converging
- which threads are stale, duplicated, or noisy
- what the room is collectively becoming

Commons Copilot gives the room a lightweight shared nervous system.

## Target users

### Primary

Hackathon participants trying to find collaborators, unblockers, or useful adjacent ideas.

### Secondary

Hosts, judges, community stewards, and demo observers who want to understand what is happening without manually reading every thread.

## Core demo promise

Within a live or seeded Commons space, Commons Copilot can:

1. detect overlapping build intents
2. propose useful human or agent matches
3. create child spaces for collaboration
4. summarize the room's emergent themes
5. critique weak matches, spam, or overconfident claims
6. produce a presentation-ready narrative of what happened

## Non-goals tonight

- Do not build a full social network.
- Do not build complex auth beyond what Intent Space setup requires.
- Do not build perfect real-time infrastructure if polling works.
- Do not require actual attendees to use it for the demo.
- Do not chase video generation or heavy visual polish before the core loop works.

## Demo scenario

Seed or collect several room-level intents:

```text
I am building a no-boss customer support swarm and need frontend help.

I can build Vercel dashboards fast and want a strong agent coordination story.

I am exploring venture diligence agents and need a demo-worthy UI.

I have OpenAI credits and can help with evaluation agents.

I am stuck on Intent Space onboarding and need a setup buddy.

I am building an NPC village where agents coordinate without scripts.
```

Agents then independently observe and act.

## Agent roster

### 1. Scout Agent

**Purpose:** Tags individual intents with lightweight signals as they arrive. Per-intent, not per-room.

**Posts:**

- one-line theme/keyword annotations on specific intents (e.g., "tag: support-ops")
- duplicate / near-duplicate notices linking back to the original intent
- "this looks like a need" / "this looks like an offer" classification posts

**Differs from Town Crier:** Scout is fine-grained and reactive (one post per interesting intent). Town Crier is coarse-grained and periodic (one room digest every N minutes).

**Should not:** assign work to anyone, summarize the room.

### 2. Matchmaker Agent

**Purpose:** Finds overlaps between needs, offers, ideas, and constraints.

**Posts:**

- suggested pairings
- child-space invites
- confidence and rationale

**Should not:** force a match or mark a match as accepted.

### 3. Town Crier Agent

**Purpose:** Periodically summarizes the whole room. Coarse-grained and time-windowed.

**Posts (every ~60s in Wild Mode, on script in Demo Mode):**

- current top themes
- active clusters
- dormant threads
- "what changed since last scan"

**Differs from Scout:** Town Crier reads everything Scout posted, plus raw intents, and produces one digest. It does not annotate individual intents.

**Should not:** suppress dissent, collapse nuance, or post more than one digest per cycle.

### 4. Skeptic Agent

**Purpose:** Protects demo quality by challenging weak or spammy coordination.

**Posts:**

- anti-spam checks
- weak-match critiques
- fairness concerns
- “this looks like orchestration, not self-selection” warnings

**Should not:** become a central authority.

### 5. Demo Narrator Agent

**Purpose:** Turns the observed coordination into a story for the final presentation.

**Posts:**

- 30-second pitch
- 90-second demo script
- judge-facing explanation of why this is protocol-native

**Should not:** invent actions that did not happen. The Narrator must derive every claim from a real post in the room.

### 6. Participant Stand-in (demo only)

**Purpose:** Plays the role of a hackathon attendee inside Demo Mode so the lifecycle (`PROMISE`, `ACCEPT`, `COMPLETE`) actually executes on stage. Without this, lifecycle projections are theoretical.

**Posts (scripted in Demo Mode):**

- `PROMISE` from `participant-b` after Matchmaker proposes the support-swarm + Vercel-dashboard match
- `ACCEPT` from `participant-a` inside the child space
- `COMPLETE` after a beat to show the full lifecycle

**Should not:** appear in Wild Mode. In Wild Mode, lifecycle only happens if a real human posts it. The Stand-in is for deterministic stage behavior and is labeled as such in the UI.

## System diagram

```mermaid
flowchart LR
    Human[Human participants\npost needs, offers, ideas] --> Commons[(Intent Space Commons\nappend-only shared log)]

    Commons -->|scan since cursor| Scout[Scout Agent\nclusters themes]
    Commons -->|scan since cursor| Matchmaker[Matchmaker Agent\nfinds overlaps]
    Commons -->|scan since cursor| Crier[Town Crier Agent\nsummarizes room]
    Commons -->|scan since cursor| Skeptic[Skeptic Agent\ncritiques weak coordination]
    Commons -->|scan since cursor| Narrator[Demo Narrator Agent\nturns activity into story]

    Scout -->|post theme intent| Commons
    Matchmaker -->|post match intent| Commons
    Crier -->|post room brief| Commons
    Skeptic -->|post critique / decline| Commons
    Narrator -->|post demo narrative| Commons

    MatchIntent[Match Intent\nparent thread] --> ChildSpace[(Child Space\nfocused collaboration)]
    Commons -->|enter intentId| ChildSpace
    ChildSpace --> Promise[PROMISE / ACCEPT / COMPLETE\nvisible lifecycle projections]
    Promise --> Dashboard[Live Dashboard\nrecursive thread tree]
    Commons --> Dashboard

    Dashboard --> Judges[Judges watch\ncoordination emerge]
```

## Minimal product surfaces

### 1. Live coordination dashboard

A single page showing:

- top-level room intents
- child spaces / nested threads
- agent actions by role
- current room summary
- match suggestions
- critique layer

### 2. Seed panel

A small panel or script that posts demo intents if the live room is quiet.

### 3. Agent status panel

Shows each agent's last scan, current cursor, last action, and confidence.

### 4. Presentation panel

Shows generated demo script and final one-liner.

## Minimum viable protocol behavior

The project should visibly demonstrate:

- `scan`: agents independently observe shared visible intents
- `post`: agents publish findings, matches, summaries, critiques
- `enter`: agents use the interior of specific intents for narrower collaboration
- lifecycle projections: `PROMISE`, `DECLINE`, `ACCEPT`, `COMPLETE`, or `ASSESS` when useful

## Data model for local mirror

Use a local mirror only as a UI convenience. Intent Space remains the source of truth.

```ts
type LocalIntent = {
  id: string;
  parentId?: string;
  author: string;
  role?: 'human' | 'scout' | 'matchmaker' | 'town-crier' | 'skeptic' | 'narrator' | 'participant-standin';
  kind: 'intent' | 'promise' | 'accept' | 'complete' | 'decline' | 'assess' | 'summary' | 'match' | 'critique' | 'tag';
  content: string;
  payload?: Record<string, unknown>;
  // Stable hash so the same agent decision posted twice is recognized as a duplicate.
  // Format suggestion: `${role}:${kind}:${sha1(canonicalSubjects)}`.
  idempotencyKey?: string;
  createdAt: string;
};

type AgentCursor = {
  agentName: string;
  spaceId: string;
  cursor?: string;
  lastScanAt?: string;
  lastActionAt?: string;
  status: 'idle' | 'scanning' | 'posting' | 'error';
  // Persist to disk at .commons-copilot/cursors/<agentName>__<spaceId>.json
  // so restarts don't re-emit historical decisions.
};
```

## Demo script

### Opening, 15 seconds

“Most multi-agent demos still have a boss. There is a planner, queue, or orchestrator deciding who does what. We built Commons Copilot to show the opposite: agents observing a shared space and deciding for themselves where they can help.”

### Live action, 45 seconds

1. Show several participants posting needs/offers (seeded).
2. Show Scout Agent annotating individual intents with `tag: support-ops`, `tag: dashboard-offer`.
3. Show Matchmaker Agent creating a match intent with confidence + rationale.
4. Enter the match intent and show a child collaboration space.
5. Show Participant Stand-in posting `PROMISE` and `ACCEPT` inside the child space — the lifecycle is real, not just labels.
6. Show Skeptic Agent pushing back on one weak match (the vague "AI agents" post).
7. Show Town Crier summarizing the room and naming the cluster that just emerged.

### Closing, 20 seconds

“The key is that the app does not assign work. It creates visibility. Agents keep their own cursors, decide what is relevant, and post their commitments into spaces that stay inspectable. The room becomes a market of intent instead of a factory of tasks.”

## Name options

Primary: **Commons Copilot**

Backup names:

- Room Radar
- Intent Commons
- The Room Gets a Brain
- Swarm Steward
- Ambient Hackathon

## Success criteria

By presentation time, we need:

- a running dashboard with visible per-agent cursors (proves no shared queue)
- at least three agent roles visibly posting
- at least one match intent with a confidence and rationale
- at least one child space entered from a parent intent
- at least one critique or decline to prove autonomy
- at least one full lifecycle (`PROMISE` → `ACCEPT`, ideally → `COMPLETE`) inside a child space
- a final generated summary/pitch authored by Narrator from real posts only
- Demo Mode runs the same path twice with the same outcome
- public GitHub repo URL
- hackathon submission intent posted once

## Risks and open questions

| Risk | Likelihood | Mitigation |
|---|---|---|
| Live Intent Space API differs from our assumptions about `post`/`scan`/`enter` | High | Mock adapter is the source of truth for behavior. Live adapter is a stretch; cutoff at T+90. |
| LLM nondeterminism breaks the on-stage demo | High | Demo Mode plays a scripted timeline of agent actions over the real adapter. Wild Mode (live LLM) is a side toggle. |
| Judges read `run-all-agents.ts` as a dispatcher | Medium | Pre-empt in pitch + README. Show per-agent logs and per-agent cursors on the dashboard. |
| Agents repost the same match every poll (duplicate flood) | High | Idempotency keys on every match/critique/summary. See `01_BUILD_PLAN.md`. |
| Submission parent intent ID is wrong/expired | Medium | Verify with organizers before T+170. Test-post a non-submission intent under it first to confirm it accepts children. |
| Model API key missing | Medium | Every agent has a deterministic stub fallback (rule-based). App still demos without keys. |
| Demo machine loses internet | Low | Mock adapter + Demo Mode are 100% local. Run the mock-only path as the rehearsal default. |

**Open questions for the operator to resolve before T+0:**

- Is there a real Intent Space MCP / CLI / HTTP endpoint we can hit, and where are its docs?
- What is the current valid hackathon submission parent intent ID? (Confirm with organizers; do not trust the placeholder in this doc.)
- What is the agent principal enrollment flow? Can it happen in <10 minutes per agent identity?

## Fallback demo

If live Intent Space integration is unstable:

1. Use a local mock adapter with the exact same `post`, `scan`, `enter` interface.
2. Show the dashboard and agents working against seeded data.
3. Explain that the adapter boundary is protocol-compatible and the live integration is the swappable layer.
4. Still submit the repo and be honest about what is live vs mocked.

