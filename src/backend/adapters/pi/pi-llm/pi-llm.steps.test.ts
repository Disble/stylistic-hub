import { createAssistantMessageEventStream, fauxAssistantMessage, fauxToolCall } from '@earendil-works/pi-ai'
import type { Api, AssistantMessage, Model } from '@earendil-works/pi-ai'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { Span } from '../../../ports/recorder'
import { createPiLlm } from './pi-llm'
import type { StreamFn } from './pi-llm.types'

/** The answer shape the tests ask for. */
const schema = z.object({ verdict: z.enum(['ok', 'fix']), notes: z.array(z.string()) })

/** A request with the given answer schema. */
const request = { system: 'You are an editor.', prompt: 'Check this text.', schema, temperature: 0 }

/** A model of the given API; only the fields the adapter reads matter. */
function modelOf(api: string): Model<Api> {
  return { id: 'm', name: 'M', api, provider: 'p' } as unknown as Model<Api>
}

/** A response that ends with `message`, as Pi's stream does. */
function playing(message: AssistantMessage) {
  const response = createAssistantMessageEventStream()
  const failed = message.stopReason === 'error'
  response.push(
    failed ? { type: 'error', reason: 'error', error: message } : { type: 'done', reason: 'stop', message }
  )
  return response
}

/** A `stream` that records its call and answers with `message`. */
function answering(message: AssistantMessage) {
  return vi.fn<StreamFn>(() => playing(message))
}

describe('createPiLlm, model by pipeline step', () => {
  const answer = fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] }))
  const global = { ...modelOf('anthropic-messages'), id: 'global' } as Model<Api>
  const own = {
    ...modelOf('openai-codex-responses'),
    provider: 'openai-codex',
    id: 'gpt-6.1-sol'
  } as Model<Api>

  it("calls the step's own model when the call carries a step", async () => {
    const fn = answering(answer)
    const modelFor = vi.fn(async () => own)
    const llm = createPiLlm({ stream: fn, getModel: async () => global, modelFor })

    await llm.structuredCall({ ...request, step: 'correction' })

    expect(modelFor).toHaveBeenCalledWith('correction')
    expect(fn.mock.calls[0]?.[0]).toBe(own)
  })

  it('calls the global model when the call carries no step, as before', async () => {
    const fn = answering(answer)
    const modelFor = vi.fn(async () => own)
    const llm = createPiLlm({ stream: fn, getModel: async () => global, modelFor })

    await llm.structuredCall(request)

    expect(modelFor).not.toHaveBeenCalled()
    expect(fn.mock.calls[0]?.[0]).toBe(global)
  })

  it('calls the global model for a step when nothing resolves steps', async () => {
    const fn = answering(answer)
    const llm = createPiLlm({ stream: fn, getModel: async () => global })

    await llm.structuredCall({ ...request, step: 'correction' })

    expect(fn.mock.calls[0]?.[0]).toBe(global)
  })

  it('asks to choose a model when the step has none and neither has the Provider screen', async () => {
    const fn = answering(answer)
    const llm = createPiLlm({
      stream: fn,
      getModel: async () => undefined,
      modelFor: async () => undefined
    })

    await expect(llm.structuredCall({ ...request, step: 'correction' })).rejects.toThrow(/Choose a model/)
    expect(fn).not.toHaveBeenCalled()
  })

  it("asks for the faster tier of the step's model, and fast mode failing for one model leaves the other", async () => {
    const failure = fauxAssistantMessage([], {
      stopReason: 'error',
      errorMessage: 'speed is not supported'
    })
    const fn = vi.fn<StreamFn>((model) => playing(model === own ? failure : answer))
    const log = vi.fn()
    const llm = createPiLlm({
      stream: fn,
      getModel: async () => global,
      modelFor: async () => own,
      fastMode: () => true,
      log
    })

    await llm.structuredCall({ ...request, step: 'feedback' }).catch(() => undefined)

    expect(fn.mock.calls[0]?.[2]).toMatchObject({ serviceTier: 'priority' })
    expect(log).toHaveBeenCalledWith(expect.stringContaining('openai-codex/gpt-6.1-sol'))
  })

  it("says whether the step's model reads images when asked for the step", async () => {
    const sees = { ...own, name: 'Own', input: ['text', 'image'] } as unknown as Model<Api>
    const llm = createPiLlm({
      stream: answering(answer),
      getModel: async () => global,
      modelFor: async () => sees
    })

    expect(await llm.imageSupport('profile-chat')).toEqual({ supported: true, model: 'Own' })
  })

  it('runs a call with its own model id and records the model it really used', async () => {
    const fn = answering(answer)
    const spans: Span[] = []
    const modelFor = vi.fn(async () => global)
    const modelById = vi.fn(async (id: string) => (id === 'openai-codex/gpt-6.1-sol' ? own : undefined))
    const llm = createPiLlm({
      stream: fn,
      getModel: async () => global,
      modelFor,
      modelById,
      recorder: { recordSpan: async (span) => void spans.push(span) }
    })

    await llm.structuredCall({ ...request, step: 'correction', model: 'openai-codex/gpt-6.1-sol' })

    expect(modelById).toHaveBeenCalledWith('openai-codex/gpt-6.1-sol')
    expect(modelFor).not.toHaveBeenCalled()
    expect(fn.mock.calls[0]?.[0]).toBe(own)
    expect(spans[0]).toMatchObject({ provider: 'openai-codex', model: 'gpt-6.1-sol' })
  })

  it('refuses a per-call model that is no longer offered instead of falling back silently', async () => {
    const fn = answering(answer)
    const llm = createPiLlm({
      stream: fn,
      getModel: async () => global,
      modelFor: async () => global,
      modelById: async () => undefined
    })

    await expect(
      llm.structuredCall({ ...request, step: 'correction', model: 'gone/model' })
    ).rejects.toMatchObject({ code: 'no_model', message: expect.stringContaining('gone/model') })
    expect(fn).not.toHaveBeenCalled()
  })
})
