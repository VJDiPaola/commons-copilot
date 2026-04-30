import { NextRequest, NextResponse } from 'next/server';
import { getMockAdapter } from '@/lib/intentSpace/mockAdapter';
import { clearCursors } from '@/lib/intentSpace/cursorStore';
import { buildDemoTimeline, type DemoContext } from '@/lib/demo/demoTimeline';

// Track if a demo run is in progress to prevent double-starts
let demoRunning = false;

export async function POST(req: NextRequest) {
  const { action } = await req.json().catch(() => ({ action: 'start' }));

  if (action === 'reset') {
    demoRunning = false;
    await getMockAdapter().reset();
    clearCursors();
    return NextResponse.json({ ok: true, action: 'reset' });
  }

  if (action === 'start') {
    if (demoRunning) {
      return NextResponse.json({ ok: false, error: 'Demo already running' }, { status: 409 });
    }
    demoRunning = true;

    // Fire and forget — client polls /api/intents to see updates arrive
    runDemoTimeline().finally(() => {
      demoRunning = false;
    });

    return NextResponse.json({ ok: true, action: 'started' });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

async function runDemoTimeline() {
  const adapter = getMockAdapter();
  const timeline = buildDemoTimeline();
  const ctx: DemoContext = {
    seedIds: {},
    matchIntentId: '',
    matchSpaceId: '',
    promiseIntentId: '',
  };

  const start = Date.now();

  for (const entry of timeline) {
    const elapsed = Date.now() - start;
    const delay = Math.max(0, entry.t - elapsed);
    if (delay > 0) await sleep(delay);
    try {
      await entry.execute(adapter, ctx);
      console.log(`[demo-timeline] t=${entry.t}ms [${entry.agent}] ${entry.label}`);
    } catch (err) {
      console.error(`[demo-timeline] error at t=${entry.t}:`, err);
    }
  }
  console.log('[demo-timeline] complete');
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
