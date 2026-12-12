import type { Api, Model } from '@earendil-works/pi-ai'
import { describe, expect, it } from 'vitest'
import { fastSupportOf, fastTierOf } from './fast-tier'
import type { FastTier } from './fast-tier.types'

/** A model as Pi lists it; only the fields the tier reads matter. */
function modelOf(provider: string, api: string, id: string): Model<Api> {
  return { id, name: id, api, provider } as unknown as Model<Api>
}

/** The payload a tier rewrites, or what it leaves when it does not touch it. */
function rewritten(tier: FastTier | undefined, payload: unknown, model: Model<Api>): unknown {
  const change = tier && 'onPayload' in tier ? tier.onPayload(payload, model) : undefined
  return change === undefined ? payload : change
}

describe('fastSupportOf', () => {
  it('names the model and says it has a faster tier', () => {
    expect(fastSupportOf(modelOf('openai-codex', 'openai-codex-responses', 'gpt-6.1-sol'))).toEqual({
      supported: true,
      model: 'openai-codex/gpt-6.1-sol'
    })
  })

  it('names a model with no faster tier and says so', () => {
    expect(fastSupportOf(modelOf('anthropic', 'anthropic-messages', 'claude-sonnet-5-5'))).toEqual({
      supported: false,
      model: 'anthropic/claude-sonnet-5-5'
    })
  })

  it('has no model and no support while none is chosen', () => {
    expect(fastSupportOf(undefined)).toEqual({ supported: false, model: null })
  })
})

describe('fastTierOf', () => {
  it.each([
    ['openai', 'openai-responses', 'gpt-5.6-sol'],
    ['openai', 'openai-responses', 'gpt-5.6-mini'],
    ['openai-codex', 'openai-codex-responses', 'gpt-6.1-sol'],
    ['openai-codex', 'openai-codex-responses', 'gpt-6-astra'],
    ['openai', 'openai-responses', 'gpt-6.2-terra'],
    ['openai', 'openai-responses', 'gpt-6.1-luna']
  ])("asks OpenAI for the priority tier through Pi's own option on %s/%s %s", (provider, api, id) => {
    expect(fastTierOf(modelOf(provider, api, id))).toEqual({ serviceTier: 'priority' })
  })

  it.each([
    ['openai', 'openai-responses', 'gpt-5.5'],
    ['openai', 'openai-responses', 'gpt-6.1-nano'],
    ['openai', 'openai-completions', 'gpt-5.6-sol'],
    ['azure-openai-responses', 'azure-openai-responses', 'gpt-5.6-sol']
  ])('leaves %s/%s %s unchanged', (provider, api, id) => {
    expect(fastTierOf(modelOf(provider, api, id))).toBeUndefined()
  })

  it.each(['claude-opus-5-5', 'claude-fable-5-2', 'claude-mythos-5-2'])(
    'adds speed "fast" to the Anthropic payload of %s and keeps the rest',
    (id) => {
      const model = modelOf('anthropic', 'anthropic-messages', id)
      const payload = { model: id, max_tokens: 10, stream: true }

      expect(rewritten(fastTierOf(model), payload, model)).toEqual({ ...payload, speed: 'fast' })
      expect(payload).not.toHaveProperty('speed')
    }
  )

  it.each(['claude-opus-5', 'claude-opus-5-5-20260101', 'claude-sonnet-5-5', 'claude-haiku-5'])(
    'leaves Anthropic %s unchanged: fast mode refuses other models',
    (id) => {
      expect(fastTierOf(modelOf('anthropic', 'anthropic-messages', id))).toBeUndefined()
    }
  )

  it.each(['gemini-4-pro', 'gemini-3.1-pro', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'])(
    'sets serviceTier "priority" in the config of the Gemini request of %s',
    (id) => {
      const model = modelOf('google', 'google-generative-ai', id)
      const payload = { model: id, contents: [], config: { temperature: 0 } }

      expect(rewritten(fastTierOf(model), payload, model)).toEqual({
        ...payload,
        config: { temperature: 0, serviceTier: 'priority' }
      })
    }
  )

  it('creates the Gemini config when the request has none', () => {
    const model = modelOf('google', 'google-generative-ai', 'gemini-3-flash')

    expect(rewritten(fastTierOf(model), { model: 'gemini-3-flash', contents: [] }, model)).toEqual({
      model: 'gemini-3-flash',
      contents: [],
      config: { serviceTier: 'priority' }
    })
  })

  it.each([
    ['google', 'google-generative-ai', 'gemini-2.5-flash'],
    ['google', 'google-generative-ai', 'gemini-2.5-pro'],
    ['google-vertex', 'google-vertex', 'gemini-3-flash']
  ])('leaves %s/%s %s unchanged', (provider, api, id) => {
    expect(fastTierOf(modelOf(provider, api, id))).toBeUndefined()
  })

  it('sorts OpenRouter by throughput for any model, merging into the provider preferences already there', () => {
    const model = modelOf('openrouter', 'openai-completions', 'anything/at-all')

    expect(rewritten(fastTierOf(model), { model: 'x', provider: { order: ['a'] } }, model)).toEqual({
      model: 'x',
      provider: { order: ['a'], sort: 'throughput' }
    })
    expect(rewritten(fastTierOf(model), { model: 'x' }, model)).toEqual({
      model: 'x',
      provider: { sort: 'throughput' }
    })
  })

  it('leaves a payload that is not an object as it is', () => {
    const model = modelOf('openrouter', 'openai-completions', 'x')

    expect(rewritten(fastTierOf(model), 'not an object', model)).toBe('not an object')
  })

  it.each([
    ['mistral', 'mistral-conversations', 'mistral-large'],
    ['groq', 'openai-completions', 'llama'],
    ['amazon-bedrock', 'bedrock-converse-stream', 'claude-opus-5-5'],
    ['p', 'anthropic-messages', 'm']
  ])('leaves %s/%s %s unchanged', (provider, api, id) => {
    expect(fastTierOf(modelOf(provider, api, id))).toBeUndefined()
  })
})
