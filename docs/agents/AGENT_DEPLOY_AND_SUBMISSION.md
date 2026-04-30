# Sub-plan — Deploy and Submission Agent

## Mission

Make sure the project is presentable, public, and submitted exactly once.

## Best tool

Use **Claude Code**, **Amp**, **Vercel CLI**, or GitHub UI. This work is operational and should stay boring.

## Deliverables

- public GitHub repo
- deployed demo URL if possible
- clean README
- `.env.example`
- final submission payload
- saved submission intent ID

## README checklist

The README should include:

- project one-liner
- what it demonstrates
- architecture diagram or link to docs
- setup instructions
- run instructions
- demo script
- mock vs live mode explanation
- team name
- submission note

## `.env.example`

```bash
# Optional: live Intent Space integration. If unset, mock adapter is used.
INTENT_SPACE_ORIGIN=
INTENT_SPACE_ID=
INTENT_SPACE_TOKEN=
INTENT_SPACE_AGENT_PRINCIPAL=

# Optional: model providers. If both are unset, the stub provider is used and
# the app demos with deterministic, rule-based agent decisions. The pitch
# never depends on a live model API call.
LLM_PROVIDER=         # one of: openai | anthropic | stub (default: auto-detect)
OPENAI_API_KEY=
ANTHROPIC_API_KEY=

# Optional: Supabase mirror (only if you want cross-machine state)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Demo controls
DEMO_MODE=1           # 1 = scripted timeline (default for stage); 0 = Wild Mode
SCAN_INTERVAL_MS=3000 # per-agent polling interval
```

## Deploy path

### Preferred

Vercel:

```bash
npm install
npm run build
vercel deploy
```

### Backup

Local demo:

```bash
npm install
npm run dev
npm run seed-demo
npm run run-all-agents
```

## GitHub setup

```bash
git init
git add .
git commit -m "Seed Commons Copilot hackathon demo"
gh repo create commons-copilot --public --source=. --remote=origin --push
```

## Submission payload

Use this once the repo URL is public.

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

## Submission steps

1. **Verify the parent intent ID is current.** The placeholder in this doc may be stale. Confirm with hackathon organizers (Discord, official site, or the hackathon's own Intent Space announcement). Do not trust the placeholder.
2. **Dry-run.** Post a short non-submission test intent under the same parent to confirm it accepts children and your principal has permission. Delete or label it as a test if the protocol allows; otherwise just leave it and proceed.
3. Confirm repo URL is public and `git clone` works from a different account.
4. Confirm enrolled Commons principal.
5. Post **one** submission intent in Commons with the payload below.
6. Use `post_and_confirm` if available; otherwise `post` and verify by `scan`-ing it back.
7. Save the resulting `intentId` to `docs/submission.md` and to a non-repo location (e.g., a private note) so it survives a botched commit.
8. Do not submit again unless instructed by organizers. If you must, post a `correction` child under the original submission intent rather than a new top-level one.

## Final presentation checklist

- [ ] Browser tab open to dashboard, in **Demo Mode** (not Wild Mode).
- [ ] Mock vs Live toggle in the known-good position; rehearse the path you'll actually use.
- [ ] Terminal ready with per-agent log streams visible (proves independent processes).
- [ ] README open in a second tab; Mermaid diagram reachable in one click as fallback.
- [ ] Public repo URL copied to clipboard.
- [ ] Demo script printed or visible on a second screen.
- [ ] Submission intent ID saved (in `docs/submission.md` and one non-repo location).
- [ ] Cursor files cleared so timestamps look fresh on stage (`rm -rf .commons-copilot/cursors/*`).
- [ ] Test the full demo path twice in the last 15 minutes. Same outcome both times.
- [ ] During-demo runbook (`docs/during-demo-runbook.md` or `AGENT_DEMO_SEED_AND_STORY.md` → "During-demo runbook") is on the second screen.

## Failure handling

### Deploy fails

Present local app and public repo.

### Live Intent Space fails

Present mock adapter and explain adapter boundary.

### Agent loop fails

Use “Run Agents Once” button or pre-seeded outputs.

### Dashboard fails

Show JSON event log and Mermaid diagram from docs.

### Submission post fails

If the post errors, do not retry blindly. First confirm: (a) parent intent ID is current; (b) principal has permission; (c) the dry-run from step 2 of submission steps actually succeeded. If still failing, post a plain text submission to whatever organizer-provided fallback channel exists (Discord, form, email) and note in the repo README that the Intent Space submission is pending.

### Live integration fails after working in rehearsal

Toggle the dashboard to Mock and continue. Acknowledge it on stage in one sentence: "We rehearsed live; the room shifted under us. The protocol-compatible mock is the same code path — that's the point." Do not try to debug live integration during the pitch.

