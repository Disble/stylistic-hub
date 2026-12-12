import { mergedInto } from './fast-tier.helpers'
import type { FastRule, FastTier } from './fast-tier.types'

/** OpenAI's Fast list: the 5.6 family, and the 6.x Sol, Astra, Terra and Luna models. */
const OPENAI_FAST = /^(gpt-5\.6-|gpt-6.*-(sol|astra|terra|luna)$)/

/** OpenAI `service_tier: "priority"`, which Pi sends as its `serviceTier` option. */
const PRIORITY: FastTier = { serviceTier: 'priority' }

/**
 * The faster tier of each provider that has one, by Pi provider id, following what the provider documents.
 * Anthropic: only these models accept `speed: "fast"`; any other model answers an error. Gemini: priority
 * inference is `serviceTier` in the request config (the SDK writes it into the body). OpenRouter: every model,
 * routed to the provider with the highest throughput.
 */
export const FAST_RULES: Readonly<Record<string, FastRule>> = {
  openai: { api: 'openai-responses', models: OPENAI_FAST, tier: PRIORITY },
  'openai-codex': { api: 'openai-codex-responses', models: OPENAI_FAST, tier: PRIORITY },
  anthropic: {
    api: 'anthropic-messages',
    models: /^claude-(opus-5-5|fable-5-2|mythos-5-2)$/,
    tier: { onPayload: mergedInto(undefined, { speed: 'fast' }) }
  },
  google: {
    api: 'google-generative-ai',
    models: /^(gemini-4|gemini-3|gemini-2\.5-flash-lite)/,
    tier: { onPayload: mergedInto('config', { serviceTier: 'priority' }) }
  },
  openrouter: { models: /^/, tier: { onPayload: mergedInto('provider', { sort: 'throughput' }) } }
}
