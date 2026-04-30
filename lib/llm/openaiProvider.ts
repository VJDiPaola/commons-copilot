import OpenAI from 'openai';
import type { LLMProvider, ClassifyResult } from './provider';

// Override via OPENAI_MODEL if your account uses a different ID.
// Common IDs to try: "gpt-5.5", "gpt-4.5-preview", "gpt-4o", "gpt-4-turbo"
const MODEL = process.env.OPENAI_MODEL ?? 'gpt-5.5';

export function createOpenAIProvider(): LLMProvider {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  return {
    name: `openai:${MODEL}`,

    async classify(prompt: string): Promise<ClassifyResult> {
      try {
        const response = await client.chat.completions.create({
          model: MODEL,
          max_completion_tokens: 200,
          messages: [
            {
              role: 'system',
              content:
                'You are a classification assistant for a hackathon coordination tool. ' +
                'Respond with JSON only: { "label": string, "confidence": number (0-1), "rationale": string (≤ 80 chars) }',
            },
            { role: 'user', content: prompt },
          ],
        });
        const text = response.choices[0]?.message?.content ?? '{}';
        const parsed = JSON.parse(text);
        return {
          label: parsed.label ?? 'unknown',
          confidence: parsed.confidence ?? 0.5,
          rationale: parsed.rationale ?? '',
        };
      } catch (err) {
        console.warn('[openaiProvider] classify error, falling back to stub:', err);
        // Graceful fallback so demo never breaks
        const { createStubProvider } = await import('./stubProvider');
        return createStubProvider().classify(prompt);
      }
    },

    async summarize(prompt: string): Promise<string> {
      try {
        const response = await client.chat.completions.create({
          model: MODEL,
          max_completion_tokens: 400,
          messages: [
            {
              role: 'system',
              content:
                'You are a room summarizer for a hackathon coordination tool. ' +
                'Write concise bullet-point summaries (≤ 5 bullets, each ≤ 80 chars). No intro sentence.',
            },
            { role: 'user', content: prompt },
          ],
        });
        return response.choices[0]?.message?.content ?? '';
      } catch (err) {
        console.warn('[openaiProvider] summarize error, falling back to stub:', err);
        const { createStubProvider } = await import('./stubProvider');
        return createStubProvider().summarize(prompt);
      }
    },
  };
}
