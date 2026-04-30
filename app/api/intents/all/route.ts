import { NextRequest, NextResponse } from 'next/server';
import { getMockAdapter } from '@/lib/intentSpace/mockAdapter';

export async function GET(req: NextRequest) {
  const spaceId = req.nextUrl.searchParams.get('spaceId') ?? undefined;
  try {
    const intents = await getMockAdapter().getAll(spaceId);
    return NextResponse.json({ intents });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
