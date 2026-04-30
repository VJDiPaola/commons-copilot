# Sub-plan — Demo Seed and Story Agent

## Mission

Make the demo deterministic, memorable, and judge-legible. The story should prove no-dispatcher coordination, not just generic agent automation.

## Best tool

Use **Claude**, **ChatGPT**, or **Codex** for copy and fixture generation. Use a coding agent if writing seed scripts.

## Deliverables

- `src/lib/demo/seedIntents.ts`
- `src/lib/demo/demoTimeline.ts` — the scripted (`t_ms`, `agent`, `action`) tuples for Demo Mode
- `scripts/seed-demo.ts`
- `docs/demo-script.md` (the 90-second narrated path)
- `docs/during-demo-runbook.md` (what to do when something breaks on stage)
- README demo section
- final 30-second and 90-second pitch

## Seed scenario

Use a mix of needs, offers, and noisy/weak posts so the agents have something to react to.

### Strong need/offer pair

- Participant A needs frontend/demo help for support swarm.
- Participant B offers Vercel dashboard skill.

Expected result:

- Matchmaker posts a high-confidence match.
- Child space is created under the match.
- Skeptic agrees or assesses it as concrete.

### Venture/evaluation pair

- Participant C is building venture diligence agents.
- Participant D offers evaluator/OpenAI credits.

Expected result:

- Matchmaker posts a match.
- Scout tags this as “visible evaluation trail.”

### Onboarding friction

- Participant E is stuck on Intent Space setup.

Expected result:

- Town Crier flags onboarding friction.
- Scout posts that setup help is an emerging need.

### Weak/noisy post

- Participant F says: “I want to build something with AI agents.”

Expected result:

- Skeptic critiques the vague intent and recommends a more specific ask.

## Seed data

```ts
export const seedIntents = [
  {
    author: 'participant-a',
    content: 'Building a no-boss customer support swarm. Need frontend help and a sharper demo story.',
    tags: ['support', 'frontend', 'demo'],
  },
  {
    author: 'participant-b',
    content: 'I can build fast Vercel dashboards. Looking for a strong Intent Space-native idea.',
    tags: ['frontend', 'vercel', 'dashboard'],
  },
  {
    author: 'participant-c',
    content: 'Exploring autonomous venture diligence agents. Need someone to help make the evaluation trail visible.',
    tags: ['venture', 'evaluation', 'visibility'],
  },
  {
    author: 'participant-d',
    content: 'I have OpenAI credits and can help build judge/evaluator agents.',
    tags: ['openai', 'evaluation', 'agents'],
  },
  {
    author: 'participant-e',
    content: 'I am stuck on onboarding to Intent Space. Need a setup buddy.',
    tags: ['onboarding', 'help'],
  },
  {
    author: 'participant-f',
    content: 'I want to build something with AI agents but have not picked a concrete use case yet.',
    tags: ['ai', 'agents', 'vague'],
  },
];
```

## 30-second pitch

Most multi-agent apps still have a hidden boss — a planner, a queue, a workflow engine. Commons Copilot has none. Five agents run independent loops against the same Intent Space. Each one keeps its own cursor, decides what to act on, and posts its decision back into the room. Watch: a Scout tags new intents, a Matchmaker proposes a pair with a confidence score, the pair opens a child space, lifecycles execute, a Skeptic kills a weak match, a Town Crier names the cluster. Every coordination move is a post anyone can inspect. The room is the program.

## 90-second pitch

Most multi-agent apps look autonomous, but the autonomy is often fake. A planner decomposes the task, a queue routes it, and agents execute assigned work.

Commons Copilot asks what happens if the room itself becomes the coordination surface. Participants post what they need or can offer. Agents maintain their own cursors, scan the shared space, and decide whether to act. The Scout clusters themes. The Matchmaker proposes pairings. The Town Crier summarizes the room. The Skeptic pushes back on weak matches. The Narrator turns the activity into a demo story.

The key is that no one assigns the work. Every useful action is visible as a post, and every focused collaboration can become a child space. That makes coordination inspectable instead of hidden inside an orchestrator.

## Demo Mode timeline (scripted)

This is the on-stage path. Every entry is one `post` against the live adapter, in order, with the listed delay. It runs against the real adapter — judges see real intents, not a video. The agents' decision functions are bypassed in Demo Mode in favor of these scripted actions.

```ts
// src/lib/demo/demoTimeline.ts (illustrative)
export const demoTimeline = [
  { t: 0,     agent: 'seed',                action: 'post all six seed intents' },
  { t: 1500,  agent: 'scout',               action: 'tag participant-a → support-ops, need' },
  { t: 2200,  agent: 'scout',               action: 'tag participant-b → frontend, offer' },
  { t: 3000,  agent: 'scout',               action: 'tag participant-f → vague (low signal)' },
  { t: 4500,  agent: 'matchmaker',          action: 'post match: a + b, score 7, confidence 0.84' },
  { t: 6000,  agent: 'matchmaker',          action: 'enter match intent → create child space' },
  { t: 7500,  agent: 'participant-standin', action: 'PROMISE in child space (b: "I will build the dashboard")' },
  { t: 9000,  agent: 'participant-standin', action: 'ACCEPT in child space (a: "yes, let\'s pair")' },
  { t: 10500, agent: 'skeptic',             action: 'critique participant-f: vague intent, recommend specific ask' },
  { t: 12000, agent: 'town-crier',          action: 'post room summary: clusters, watch items' },
  { t: 13500, agent: 'narrator',            action: 'post 30s pitch derived from posts above' },
];
```

The total scripted runtime is ~15s, leaving margin inside a 90-second pitch.

## Demo beats (narrated, ~90s)

1. **0–10s.** Open the dashboard. State the one-liner. Click "Seed Demo Room" — six intents land in the left column.
2. **10–25s.** Scout begins tagging individual intents. Color-coded `tag:` posts appear next to each intent. Note: each agent has its own cursor in the right column.
3. **25–40s.** Matchmaker posts a match (a + b) with a confidence pill. Click into the match — child space opens.
4. **40–55s.** In the child space: Participant Stand-in posts `PROMISE`, then `ACCEPT`. The lifecycle is real, not a label. Call this out.
5. **55–70s.** Back to the room. Skeptic critiques the vague "AI agents" post. Town Crier posts a room summary.
6. **70–90s.** Narrator's generated pitch appears in the bottom-right. Read its first line. Close with the dispatcher line: "If you removed `run-all-agents` and started each loop in five terminals, this would behave identically. The room is the only shared state."

## During-demo runbook

If something goes wrong on stage:

| Failure | Recover by |
|---|---|
| Demo Mode timeline stalls | Click "Run Agents Once" — Wild Mode produces a similar (less deterministic) version. |
| Live adapter throws | Toggle to Mock. Acknowledge it: "we're on the protocol-compatible mock; the boundary is the point." |
| Dashboard layout breaks | Open the README diagram in a second tab; narrate from the diagram. |
| Narrator post fails | Read the printed 30-second pitch from `docs/demo-script.md`. |
| Stage internet fails | Mock + Demo Mode are 100% local; no external dependency in the rehearsal path. |

## Anti-failure script

If live integration fails, say:

“This demo is running against our protocol-compatible mock adapter. The important part is that the whole app is built around the same `post`, `scan`, and `enter` boundary. The live Intent Space adapter is isolated, so the behavior we are demonstrating is the coordination model, not a hardcoded workflow.”

## Do not do

- Do not claim live data if using mock mode.
- Do not over-explain implementation details during the pitch.
- Do not spend time on a long slideshow.
- Do not bury the core insight: visible coordination without assignment.

