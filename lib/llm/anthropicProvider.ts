import type { LLMProvider, ClassifyResult } from './provider';

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-4-5';

export function createAnthropicProvider(): LLMProvider {
  // Lazy import so the app doesn't crash if @anthropic-ai/sdk is not installed
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let Anthropic: any = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    Anthropic = require('@anthropic-ai/sdk').default;
  } catch {
    console.warn('[anthropicProvider] @anthropic-ai/sdk not installed; falling back to stub');
  }

  const client = Anthropic ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) : null;

  async function callStub(prompt: string, method: 'classify' | 'summarize') {
    const { createStubProvider } = await import('./stubProvider');
    const stub = createStubProvider();
    return method === 'classify' ? stub.classify(prompt) : stub.summarize(prompt);
  }

  return {
    name: `anthropic:${MODEL}`,

    async classify(prompt: string): Promise<ClassifyResult> {
      if (!client) return callStub(prompt, 'classify') as Promise<ClassifyResult>;
      try {
        const response = await (client as any).messages.create({
          model: MODEL,
          max_tokens: 200,
          system:
            'You are a classification assistant. Respond with JSON only: ' +
            '{ "label": string, "confidence": number (0-1), "rationale": string (≤ 80 chars) }',
          messages: [{ role: 'user', content: prompt }],
        });
        const text = response.content[0]?.text ?? '{}';
        const parsed = JSON.parse(text);
        return {
          label: parsed.label ?? 'unknown',
          confidence: parsed.confidence ?? 0.5,
          rationale: parsed.rationale ?? '',
        };
      } catch (err) {
        console.warn('[anthropicProvider] classify error:', err);
        return callStub(prompt, 'classify') as Promise<ClassifyResult>;
      }
    },

    async summarize(prompt: string): Promise<string> {
      if (!client) return callStub(prompt, 'summarize') as Promise<string>;
      try {
        const response = await (client as any).messages.create({
          model: MODEL,
          max_tokens: 400,
          system:
            'Write concise bullet-point summaries (≤ 5 bullets, each ≤ 80 chars). No intro sentence.',
          messages: [{ role: 'user', content: prompt }],
        });
        return response.content[0]?.text ?? '';
      } catch (err) {
        console.warn('[anthropicProvider] summarize error:', err);
        return callStub(prompt, 'summarize') as Promise<string>;
      }
    },
  };
}
