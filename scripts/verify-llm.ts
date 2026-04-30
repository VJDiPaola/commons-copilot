/**
 * Direct smoke test of the LLM provider — proves the OpenAI key is wired in.
 * Calls classify() with a known-good prompt and prints the result.
 */

import { getProvider } from '../lib/llm/provider';

async function main() {
  const llm = getProvider();
  console.log(`provider: ${llm.name}`);

  const result = await llm.classify(
    'Participant says: "I need help wiring up the dashboard frontend, anyone good with React?". ' +
      'Classify as one of: need | offer | other.'
  );
  console.log('classify ->', JSON.stringify(result, null, 2));

  const summary = await llm.summarize(
    'Hackathon room recent posts: ' +
      '[1] need help with React dashboard. ' +
      '[2] can offer Vercel credits. ' +
      '[3] looking for evaluator. ' +
      'Produce a short situation summary.'
  );
  console.log('summarize ->');
  console.log(summary);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
