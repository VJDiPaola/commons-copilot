/**
 * run-agent.ts <agentName>
 *
 * Runs a single named agent loop. Use this to prove that run-all-agents
 * is a supervisor: open five terminals, run each agent separately,
 * and the system behaves identically.
 *
 * Usage: npm run agent -- scout
 *        npm run agent -- matchmaker
 *        npm run agent -- town-crier
 *        npm run agent -- skeptic
 *        npm run agent -- narrator
 */

import { getMockAdapter, ROOT_SPACE_ID } from '../lib/intentSpace/mockAdapter';
import { startLoop } from '../lib/agents/runLoop';
import { decideScoutActions } from '../lib/agents/scout';
import { decideMatchmakerActions } from '../lib/agents/matchmaker';
import { decideTownCrierActions } from '../lib/agents/townCrier';
import { decideSkepticActions } from '../lib/agents/skeptic';
import { decideNarratorActions } from '../lib/agents/narrator';

const DECIDE_MAP = {
  scout: decideScoutActions,
  matchmaker: decideMatchmakerActions,
  'town-crier': decideTownCrierActions,
  skeptic: decideSkepticActions,
  narrator: decideNarratorActions,
};

const INTERVALS = {
  'town-crier': parseInt(process.env.TOWN_CRIER_WINDOW_MS ?? '60000', 10),
};

const agentName = process.argv[2];
if (!agentName || !(agentName in DECIDE_MAP)) {
  console.error(`Usage: npm run agent -- <name>\nValid names: ${Object.keys(DECIDE_MAP).join(', ')}`);
  process.exit(1);
}

const decide = DECIDE_MAP[agentName as keyof typeof DECIDE_MAP];
const intervalMs = INTERVALS[agentName as keyof typeof INTERVALS] ?? parseInt(process.env.SCAN_INTERVAL_MS ?? '3000', 10);

console.log(`[${agentName}] starting — interval=${intervalMs}ms, space=${ROOT_SPACE_ID}`);
console.log(`[${agentName}] cursor will be persisted at .commons-copilot/cursors/${agentName}__root.json\n`);

const stop = startLoop({
  agentName,
  spaceId: ROOT_SPACE_ID,
  adapter: getMockAdapter(),
  decide,
  intervalMs,
  jitterMs: 300,
  onAction: (action) => {
    console.log(`  [${agentName}] → ${action.kind}: ${action.content.slice(0, 80).replace(/\n/g, ' ')}`);
  },
});

process.on('SIGINT', () => {
  console.log(`\n[${agentName}] stopping`);
  stop();
  process.exit(0);
});
