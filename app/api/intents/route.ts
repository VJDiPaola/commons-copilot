import { NextRequest, NextResponse } from 'next/server';
import { getMockAdapter } from '@/lib/intentSpace/mockAdapter';

function getAdapter() {
  // TODO: swap to liveAdapter when INTENT_SPACE_TOKEN is set and verify-live-adapter passes
  return getMockAdapter();
}

export async function GET(req: NextRequest) {
  const spaceId = req.nextUrl.searchParams.get('spaceId') ?? 'root';
  const since = req.nextUrl.searchParams.get('since') ?? undefined;
  try {
    const result = await getAdapter().scan({ spaceId, since });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await getAdapter().post(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
