import { NextRequest, NextResponse } from 'next/server';
import { getMockAdapter } from '@/lib/intentSpace/mockAdapter';

export async function POST(req: NextRequest) {
  try {
    const { intentId } = await req.json();
    if (!intentId) return NextResponse.json({ error: 'intentId required' }, { status: 400 });
    const result = await getMockAdapter().enter({ intentId });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
