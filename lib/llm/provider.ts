/**
 * LLM provider abstraction.
 *
 * Selection order:
 *   1. LLM_PROVIDER env var (openai | anthropic | stub)
 *   2. First key found (OPENAI_API_KEY → openai, ANTHROPIC_API_KEY → anthropic)
 *   3. stubProvider (always available, fully deterministic)
 *
 * All agent LLM calls go through classify(). Demo Mode bypasses this entirely
 * and uses scripted decisions, so the on-stage demo never depends on an API call.
 */

export type ClassifyResult = {
  label: string;
  confidence: number;
  rationale: string;
};

export type LLMProvider = {
  name: string;
  classify(prompt: string): Promise<ClassifyResult>;
  summarize(prompt: string): Promise<string>;
};

let _provider: LLMProvider | null = null;

export function getProvider(): LLMProvider {
  if (_provider) return _provider;

  const explicit = (process.env.LLM_PROVIDER ?? '').toLowerCase();
  if (explicit === 'openai' || (!explicit && process.env.OPENAI_API_KEY)) {
    const { createOpenAIProvider } = require('./openaiProvider');
    _provider = createOpenAIProvider();
    return _provider!;
  }
  if (explicit === 'anthropic' || (!explicit && process.env.ANTHROPIC_API_KEY)) {
    const { createAnthropicProvider } = require('./anthropicProvider');
    _provider = createAnthropicProvider();
    return _provider!;
  }

  const { createStubProvider } = require('./stubProvider');
  _provider = createStubProvider();
  return _provider!;
}
