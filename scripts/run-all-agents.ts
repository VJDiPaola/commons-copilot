/**
 * run-all-agents.ts
 *
 * Starts one independent timer per agent. This is a SUPERVISOR, not a router.
 * - Each agent owns its cursor (read/write from disk independently)
 * - No shared queue, no work-stealing
 * - Town Crier runs on a slower 60s cadence
 * - Each agent has ±300ms jitter so scans visibly interleave on the dashboard
 *
 * To prove this is not a dispatcher: kill this script and start each agent in
 * its own terminal with `npm run agent <name>`. Behaviour is identical.
 */

import { getMockAdapter } from '../lib/intentSpace/mockAdapter';
import { startLoop } from '../lib/agents/runLoop';
import { decideScoutActions } from '../lib/agents/scout';
import { decideMatchmakerActions } from '../lib/agents/matchmaker';
import { decideTownCrierActions } from '../lib/agents/townCrier';
import { decideSkepticActions } from '../lib/agents/skeptic';
import { decideNarratorActions } from '../lib/agents/narrator';
import { ROOT_SPACE_ID } from '../lib/intentSpace/mockAdapter';

const SPACE_ID = ROOT_SPACE_ID;
const adapter = getMockAdapter();
const SCAN_INTERVAL = parseInt(process.env.SCAN_INTERVAL_MS ?? '3000', 10);
const TOWN_CRIER_INTERVAL = parseInt(process.env.TOWN_CRIER_WINDOW_MS ?? '60000', 10);

console.log('=== Commons Copilot — Agent Supervisor ===');
console.log('Each agent runs an independent loop with its own cursor.');
console.log('This runner starts processes; it does not assign work.\n');

const agents = [
  {
    name: 'scout',
    decide: decideScoutActions,
    intervalMs: SCAN_INTERVAL,
    jitterMs: 300,
  },
  {
    name: 'matchmaker',
    decide: decideMatchmakerActions,
    intervalMs: SCAN_INTERVAL,
    jitterMs: 300,
  },
  {
    name: 'skeptic',
    decide: decideSkepticActions,
    intervalMs: SCAN_INTERVAL,
    jitterMs: 300,
  },
  {
    name: 'narrator',
    decide: decideNarratorActions,
    intervalMs: SCAN_INTERVAL,
    jitterMs: 300,
  },
  {
    name: 'town-crier',
    decide: decideTownCrierActions,
    intervalMs: TOWN_CRIER_INTERVAL, // slower cadence
    jitterMs: 500,
  },
];

const stopFns = agents.map(({ name, decide, intervalMs, jitterMs }) => {
  console.log(`[supervisor] starting ${name} (interval=${intervalMs}ms ±${jitterMs}ms)`);
  return startLoop({
    agentName: name,
    spaceId: SPACE_ID,
    adapter,
    decide,
    intervalMs,
    jitterMs,
    onAction: (action) => {
      console.log(`  [${name}] → ${action.kind}: ${action.content.slice(0, 60).replace(/\n/g, ' ')}`);
    },
  });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[supervisor] SIGINT — stopping all agents');
  stopFns.forEach((stop) => stop());
  process.exit(0);
});

process.on('SIGTERM', () => {
  stopFns.forEach((stop) => stop());
  process.exit(0);
});

console.log('\nAgents running. Ctrl+C to stop.\n');
