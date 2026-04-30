import { getMockAdapter, ROOT_SPACE_ID } from '../lib/intentSpace/mockAdapter';
import { seedIntents } from '../lib/demo/seedIntents';
import { makeKey } from '../lib/intentSpace/idempotency';
import { seenKey } from '../lib/intentSpace/idempotency';

async function main() {
  const adapter = getMockAdapter();
  let count = 0;
  for (const seed of seedIntents) {
    const key = makeKey('seed', 'intent', [seed.author]);
    if (await seenKey(adapter, key)) {
      console.log(`skip (already seeded): ${seed.author}`);
      continue;
    }
    const { intentId } = await adapter.post({
      content: seed.content,
      author: seed.author,
      kind: 'intent',
      tags: [...seed.tags],
      spaceId: ROOT_SPACE_ID,
      idempotencyKey: key,
    });
    console.log(`seeded: ${seed.author} → ${intentId}`);
    count++;
  }
  console.log(`\nDone. ${count} new intents posted.`);
}

main().catch(console.error);
