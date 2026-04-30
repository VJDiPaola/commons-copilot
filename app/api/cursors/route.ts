import { NextResponse } from 'next/server';
import { readAllCursors } from '@/lib/intentSpace/cursorStore';

export async function GET() {
  try {
    const cursors = readAllCursors();
    return NextResponse.json({ cursors });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
