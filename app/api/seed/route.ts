import { NextResponse } from 'next/server';
import { getMockAdapter, ROOT_SPACE_ID } from '@/lib/intentSpace/mockAdapter';
import { makeKey } from '@/lib/intentSpace/idempotency';
import { seenKey } from '@/lib/intentSpace/idempotency';
import { seedIntents } from '@/lib/demo/seedIntents';

export async function POST() {
  try {
    const adapter = getMockAdapter();
    const posted: string[] = [];

    for (const seed of seedIntents) {
      const key = makeKey('seed', 'intent', [seed.author]);
      if (await seenKey(adapter, key)) continue;
      const { intentId } = await adapter.post({
        content: seed.content,
        author: seed.author,
        kind: 'intent',
        tags: [...seed.tags],
        spaceId: ROOT_SPACE_ID,
        idempotencyKey: key,
      });
      posted.push(intentId);
    }

    return NextResponse.json({ posted, count: posted.length });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
