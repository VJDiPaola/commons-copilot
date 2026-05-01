import type { LLMProvider, ClassifyResult } from './provider';
import { createStubProvider } from './stubProvider';

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-5';

export function createAnthropicProvider(): LLMProvider {
  const stub = createStubProvider();

  return {
    name: `anthropic:${MODEL}:stub-fallback`,

    async classify(prompt: string): Promise<ClassifyResult> {
      console.warn('[anthropicProvider] SDK not installed; falling back to stub');
      return stub.classify(prompt);
    },

    async summarize(prompt: string): Promise<string> {
      console.warn('[anthropicProvider] SDK not installed; falling back to stub');
      return stub.summarize(prompt);
    },
  };
}
