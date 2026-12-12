import {
  createAssistantMessageEventStream,
  createModels,
  fauxAssistantMessage,
  fauxProvider,
  fauxText,
  fauxToolCall
} from '@earendil-works/pi-ai'
import type { Api, AssistantMessage, AssistantMessageEvent, Context, Model } from '@earendil-works/pi-ai'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createPiLlm } from './pi-llm'
import type { LlmProgress } from '../../../ports/llm'
import type { StreamFn } from './pi-llm.types'

/** The answer shape the tests ask for. */
const schema = z.object({ verdict: z.enum(['ok', 'fix']), notes: z.array(z.string()) })

/** A request with the given answer schema. */
const request = { system: 'You are an editor.', prompt: 'Check this text.', schema, temperature: 0 }

/** A model of the given API; only the fields the adapter reads matter. */
function modelOf(api: string): Model<Api> {
  return { id: 'm', name: 'M', api, provider: 'p' } as unknown as Model<Api>
}

/** A response that plays `events` and ends with `message`, as Pi's stream does. */
function playing(message: AssistantMessage, events: AssistantMessageEvent[] = []) {
  const response = createAssistantMessageEventStream()
  for (const event of events) response.push(event)
  const failed = message.stopReason === 'error' || message.stopReason === 'aborted'
  response.push(
    failed
      ? { type: 'error', reason: message.stopReason as 'error' | 'aborted', error: message }
      : { type: 'done', reason: 'stop', message }
  )
  return response
}

/** A `stream` that records its call and answers with `message`. */
function answering(message: AssistantMessage, events: AssistantMessageEvent[] = []) {
  return vi.fn<StreamFn>(() => playing(message, events))
}

describe('createPiLlm', () => {
  it('round-trips a forced submit call through Pi with a scripted provider', async () => {
    const faux = fauxProvider()
    faux.setResponses([fauxAssistantMessage(fauxToolCall('submit', { verdict: 'fix', notes: ['comma'] }))])
    const models = createModels()
    models.setProvider(faux.provider)
    const llm = createPiLlm({
      stream: (model, context, options) => models.stream(model, context, options),
      getModel: async () => faux.getModel()
    })

    await expect(llm.structuredCall(request)).resolves.toEqual({ verdict: 'fix', notes: ['comma'] })
  })

  it('sends the prompts and one submit tool whose parameters are the JSON Schema of the answer', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('anthropic-messages') })

    await llm.structuredCall(request)

    const context = fn.mock.calls[0]?.[1] as Context
    expect(context.systemPrompt).toContain('You are an editor.')
    expect(context.messages).toMatchObject([{ role: 'user', content: 'Check this text.' }])
    expect(context.tools).toHaveLength(1)
    expect(context.tools?.[0]).toMatchObject({
      name: 'submit',
      parameters: {
        type: 'object',
        properties: { verdict: { enum: ['ok', 'fix'] } },
        required: ['verdict', 'notes']
      }
    })
    expect(fn.mock.calls[0]?.[2]).toMatchObject({ temperature: 0 })
  })

  it('leaves the temperature to the provider when the request sets none', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('anthropic-messages') })

    await llm.structuredCall({ system: 's', prompt: 'p', schema })

    expect(fn.mock.calls[0]?.[2]).not.toHaveProperty('temperature')
  })

  it("abandons the call when the caller's signal aborts", async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('anthropic-messages') })
    const caller = new AbortController()

    await llm.structuredCall({ ...request, signal: caller.signal })
    const signal = fn.mock.calls[0]?.[2]?.signal as AbortSignal
    expect(signal.aborted).toBe(false)
    caller.abort()

    expect(signal.aborted).toBe(true)
  })

  it.each([
    ['anthropic-messages', { type: 'tool', name: 'submit' }],
    ['bedrock-converse-stream', { type: 'tool', name: 'submit' }],
    ['openai-completions', { type: 'function', function: { name: 'submit' } }],
    ['mistral-conversations', { type: 'function', function: { name: 'submit' } }],
    ['pi-messages', { type: 'function', function: { name: 'submit' } }],
    ['openai-responses', { type: 'function', name: 'submit' }],
    ['azure-openai-responses', { type: 'function', name: 'submit' }],
    ['google-generative-ai', 'any'],
    ['google-vertex', 'any'],
    ['openai-codex-responses', 'required']
  ])('forces the submit tool on %s', async (api, toolChoice) => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf(api) })

    await llm.structuredCall(request)

    expect(fn.mock.calls[0]?.[2]).toMatchObject({ toolChoice })
  })

  it('gives each call its own session, which OpenCode requires to route the request', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('openai-completions') })

    await llm.structuredCall(request)
    await llm.structuredCall(request)

    const [first, second] = fn.mock.calls.map((call) => call[2]?.sessionId)
    expect(first).toMatch(/^[0-9a-f-]{36}$/)
    expect(second).toMatch(/^[0-9a-f-]{36}$/)
    expect(first).not.toBe(second)
  })

  it('leaves the tool choice to an unknown API and still requires the submit call', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('some-future-api') })

    await llm.structuredCall(request)

    expect(fn.mock.calls[0]?.[2]).not.toHaveProperty('toolChoice')
  })

  it('leaves the tool choice alone on models where Pi always thinks, which refuse a forced tool', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const thinking = {
      ...modelOf('anthropic-messages'),
      compat: { supportsMidConvoEffort: true }
    } as Model<Api>
    const llm = createPiLlm({ stream: fn, getModel: async () => thinking })

    await expect(llm.structuredCall(request)).resolves.toEqual({ verdict: 'ok', notes: [] })
    expect(fn.mock.calls[0]?.[2]).not.toHaveProperty('toolChoice')
  })

  it('leaves the tool choice alone on reasoning models whose thinking cannot be turned off', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    // As DeepSeek V4.1 Flash on OpenCode Go, which answers 400 to a forced tool.
    const alwaysOn = {
      ...modelOf('openai-completions'),
      reasoning: true,
      thinkingLevelMap: { off: null, high: 'high' }
    } as unknown as Model<Api>
    const llm = createPiLlm({ stream: fn, getModel: async () => alwaysOn })

    await expect(llm.structuredCall(request)).resolves.toEqual({ verdict: 'ok', notes: [] })
    expect(fn.mock.calls[0]?.[2]).not.toHaveProperty('toolChoice')
  })

  it('still forces the tool on reasoning models whose thinking can be turned off', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const optional = { ...modelOf('openai-completions'), reasoning: true } as Model<Api>
    const llm = createPiLlm({ stream: fn, getModel: async () => optional })

    await llm.structuredCall(request)

    expect(fn.mock.calls[0]?.[2]).toMatchObject({
      toolChoice: { type: 'function', function: { name: 'submit' } }
    })
  })

  it('accepts null for an optional field, as strict tool schemas send it', async () => {
    const optional = z.object({ anchor: z.string(), suggestedText: z.string().optional() })
    const fn = answering(
      fauxAssistantMessage(fauxToolCall('submit', { anchor: 'fuistes', suggestedText: null }))
    )
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('anthropic-messages') })

    await expect(llm.structuredCall({ ...request, schema: optional })).resolves.toEqual({ anchor: 'fuistes' })
  })

  it('keeps null where the schema allows it', async () => {
    const nullable = z.object({ previous: z.string().nullable() })
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { previous: null })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('anthropic-messages') })

    await expect(llm.structuredCall({ ...request, schema: nullable })).resolves.toEqual({ previous: null })
  })

  it('sends the schema without its $schema dialect marker', async () => {
    const fn = answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] })))
    const llm = createPiLlm({ stream: fn, getModel: async () => modelOf('anthropic-messages') })

    await llm.structuredCall(request)

    expect((fn.mock.calls[0]?.[1] as Context).tools?.[0]?.parameters).not.toHaveProperty('$schema')
  })

  it('fails when the model answers with text instead of the submit call', async () => {
    const llm = createPiLlm({
      stream: answering(fauxAssistantMessage(fauxText('Here is my answer'))),
      getModel: async () => modelOf('anthropic-messages')
    })

    await expect(llm.structuredCall(request)).rejects.toThrow(/did not call submit \(stop reason: \w+\)/)
  })

  it('fails when the submitted answer does not match the schema', async () => {
    const llm = createPiLlm({
      stream: answering(fauxAssistantMessage(fauxToolCall('submit', { verdict: 'maybe', notes: [] }))),
      getModel: async () => modelOf('anthropic-messages')
    })

    await expect(llm.structuredCall(request)).rejects.toThrow(/does not match the schema.*verdict/s)
  })

  it('reports the provider error of a failed request', async () => {
    const llm = createPiLlm({
      stream: answering(fauxAssistantMessage([], { stopReason: 'error', errorMessage: 'rate limited' })),
      getModel: async () => modelOf('anthropic-messages')
    })

    await expect(llm.structuredCall(request)).rejects.toThrow(/rate limited/)
  })

  it('asks for a model when none is chosen', async () => {
    const llm = createPiLlm({ stream: vi.fn<StreamFn>(), getModel: async () => undefined })

    await expect(llm.structuredCall(request)).rejects.toThrow(/Choose a model/)
  })

  it('gives up on a model that does not answer in time', async () => {
    const stream = vi.fn<StreamFn>((_model, _context, options) => {
      const response = createAssistantMessageEventStream()
      options?.signal?.addEventListener('abort', () =>
        response.push({
          type: 'error',
          reason: 'aborted',
          error: { ...fauxAssistantMessage(fauxText('')), stopReason: 'aborted' }
        })
      )
      return response
    })
    const llm = createPiLlm({ stream, getModel: async () => modelOf('anthropic-messages'), timeoutMs: 20 })

    await expect(llm.structuredCall(request)).rejects.toThrow(/did not answer within 0\.02 s/)
  })

  describe('fast mode', () => {
    const answer = fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] }))
    const failure = fauxAssistantMessage([], {
      stopReason: 'error',
      errorMessage: 'speed is not supported\nfor this model'
    })
    const codex = {
      ...modelOf('openai-codex-responses'),
      provider: 'openai-codex',
      id: 'gpt-6.1-sol'
    } as Model<Api>
    const opus = {
      ...modelOf('anthropic-messages'),
      provider: 'anthropic',
      id: 'claude-opus-5-5'
    } as Model<Api>

    /** The options of the n-th model call. */
    const optionsOf = (fn: ReturnType<typeof answering>, n = 0) => fn.mock.calls[n]?.[2]

    /** A response that ends in an abort when its signal does, as a hung provider call does. */
    const hanging = (options: Parameters<StreamFn>[2]) => {
      const response = createAssistantMessageEventStream()
      options?.signal?.addEventListener('abort', () =>
        response.push({
          type: 'error',
          reason: 'aborted',
          error: { ...fauxAssistantMessage(fauxText('')), stopReason: 'aborted' }
        })
      )
      return response
    }

    it('asks for the faster tier of a model that has one, when the switch is on', async () => {
      const fn = answering(answer)
      const llm = createPiLlm({ stream: fn, getModel: async () => codex, fastMode: () => true })

      await llm.structuredCall(request)

      expect(optionsOf(fn)).toMatchObject({ serviceTier: 'priority' })
    })

    it('retries a rate-limited fast call once at the standard tier and stops asking for fast for that model', async () => {
      const limited = fauxAssistantMessage([], { stopReason: 'error', errorMessage: '429 rate limited' })
      const fn = vi
        .fn<StreamFn>()
        .mockImplementationOnce(() => playing(limited))
        .mockImplementation(() => playing(answer))
      const llm = createPiLlm({
        stream: fn,
        getModel: async () => codex,
        fastMode: () => true,
        log: () => {}
      })

      await llm.structuredCall(request)
      await llm.structuredCall(request)

      expect(optionsOf(fn, 0)).toMatchObject({ serviceTier: 'priority' })
      expect(optionsOf(fn, 1)?.serviceTier).toBeUndefined()
      expect(optionsOf(fn, 2)?.serviceTier).toBeUndefined()
    })

    it('rewrites the payload for a provider whose fast tier is a payload field', async () => {
      const fn = answering(answer)
      const llm = createPiLlm({ stream: fn, getModel: async () => opus, fastMode: () => true })

      await llm.structuredCall(request)

      const onPayload = optionsOf(fn)?.onPayload as (payload: unknown, model: Model<Api>) => unknown
      expect(onPayload({ model: 'claude-opus-5-5' }, opus)).toEqual({
        model: 'claude-opus-5-5',
        speed: 'fast'
      })
    })

    it('sends the request as before when the switch is off, and reads the switch on every call', async () => {
      const fn = answering(answer)
      let on = false
      const llm = createPiLlm({ stream: fn, getModel: async () => codex, fastMode: async () => on })

      await llm.structuredCall(request)
      on = true
      await llm.structuredCall(request)

      expect(optionsOf(fn, 0)).not.toHaveProperty('serviceTier')
      expect(optionsOf(fn, 0)).not.toHaveProperty('onPayload')
      expect(optionsOf(fn, 1)).toMatchObject({ serviceTier: 'priority' })
    })

    it('sends the request as before without a switch, and for a model with no faster tier', async () => {
      const fn = answering(answer)
      const plain = createPiLlm({ stream: fn, getModel: async () => codex })
      const other = createPiLlm({
        stream: fn,
        getModel: async () => modelOf('anthropic-messages'),
        fastMode: () => true
      })

      await plain.structuredCall(request)
      await other.structuredCall(request)

      for (const n of [0, 1]) {
        expect(optionsOf(fn, n)).not.toHaveProperty('serviceTier')
        expect(optionsOf(fn, n)).not.toHaveProperty('onPayload')
      }
    })

    it('retries once at the standard tier when a fast call fails, and stops asking for fast for that model', async () => {
      const fn = vi
        .fn<StreamFn>()
        .mockImplementationOnce(() => playing(failure))
        .mockImplementation(() => playing(answer))
      const log = vi.fn()
      const llm = createPiLlm({ stream: fn, getModel: async () => codex, fastMode: () => true, log })

      await expect(llm.structuredCall(request)).resolves.toEqual({ verdict: 'ok', notes: [] })
      await llm.structuredCall(request)

      expect(fn).toHaveBeenCalledTimes(3)
      expect(optionsOf(fn, 0)).toMatchObject({ serviceTier: 'priority' })
      expect(optionsOf(fn, 1)).not.toHaveProperty('serviceTier')
      expect(optionsOf(fn, 2)).not.toHaveProperty('serviceTier')
      expect(log).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenCalledWith(
        'fast mode failed for openai-codex/gpt-6.1-sol (speed is not supported for this model); retrying at the standard tier and not asking for fast again until the server restarts'
      )
    })

    it('keeps asking for fast on the other models after one failed', async () => {
      const fn = vi
        .fn<StreamFn>()
        .mockImplementationOnce(() => playing(failure))
        .mockImplementation(() => playing(answer))
      let model = codex
      const llm = createPiLlm({ stream: fn, getModel: async () => model, fastMode: () => true, log: vi.fn() })

      await llm.structuredCall(request)
      model = opus
      await llm.structuredCall(request)

      expect(optionsOf(fn, 2)).toHaveProperty('onPayload')
    })

    it("reports the standard retry's failure when both attempts fail", async () => {
      const fn = vi
        .fn<StreamFn>()
        .mockImplementationOnce(() => playing(failure))
        .mockImplementation(() =>
          playing(fauxAssistantMessage([], { stopReason: 'error', errorMessage: 'overloaded' }))
        )
      const llm = createPiLlm({ stream: fn, getModel: async () => codex, fastMode: () => true, log: vi.fn() })

      await expect(llm.structuredCall(request)).rejects.toThrow(/overloaded/)
      expect(fn).toHaveBeenCalledTimes(2)
    })

    it("does not retry when the caller's signal aborted the call", async () => {
      const caller = new AbortController()
      const fn = vi.fn<StreamFn>(() => {
        caller.abort()
        return playing(fauxAssistantMessage([], { stopReason: 'aborted' }))
      })
      const log = vi.fn()
      const llm = createPiLlm({ stream: fn, getModel: async () => codex, fastMode: () => true, log })

      await expect(llm.structuredCall({ ...request, signal: caller.signal })).rejects.toThrow(
        /The model request failed: aborted/
      )
      expect(fn).toHaveBeenCalledTimes(1)
      expect(log).not.toHaveBeenCalled()
    })

    it('does not retry a fast call that timed out, and fails with the usual message', async () => {
      const stream = vi.fn<StreamFn>((_model, _context, options) => hanging(options))
      const llm = createPiLlm({ stream, getModel: async () => codex, fastMode: () => true, timeoutMs: 20 })

      await expect(llm.structuredCall(request)).rejects.toThrow(
        /openai-codex\/gpt-6\.1-sol did not answer within 0\.02 s/
      )
      expect(stream).toHaveBeenCalledTimes(1)
    })

    it('lets one overall timeout cover the fast attempt and its standard retry', async () => {
      const stream = vi
        .fn<StreamFn>()
        .mockImplementationOnce(() => playing(failure))
        .mockImplementation((_model, _context, options) => hanging(options))
      const llm = createPiLlm({
        stream,
        getModel: async () => codex,
        fastMode: () => true,
        log: vi.fn(),
        timeoutMs: 30
      })

      await expect(llm.structuredCall(request)).rejects.toThrow(/did not answer within 0\.03 s/)
      expect(stream).toHaveBeenCalledTimes(2)
    })
  })

  describe('images', () => {
    const reading = { ...modelOf('anthropic-messages'), input: ['text', 'image'] } as Model<Api>
    const blind = { ...modelOf('anthropic-messages'), input: ['text'] } as Model<Api>
    const picture = { mimeType: 'image/png', data: 'iVBORw0KGgo=' }
    const answer = fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] }))

    it('sends the prompt and then each picture as the content of the user message', async () => {
      const fn = answering(answer)
      const llm = createPiLlm({ stream: fn, getModel: async () => reading })

      await llm.structuredCall({ ...request, images: [picture, { ...picture, mimeType: 'image/jpeg' }] })

      expect((fn.mock.calls[0]?.[1] as Context).messages).toMatchObject([
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Check this text.' },
            { type: 'image', mimeType: 'image/png', data: 'iVBORw0KGgo=' },
            { type: 'image', mimeType: 'image/jpeg', data: 'iVBORw0KGgo=' }
          ]
        }
      ])
    })

    it('keeps the prompt as plain text when there are no pictures', async () => {
      const fn = answering(answer)
      const llm = createPiLlm({ stream: fn, getModel: async () => reading })

      await llm.structuredCall({ ...request, images: [] })

      expect((fn.mock.calls[0]?.[1] as Context).messages).toMatchObject([
        { role: 'user', content: 'Check this text.' }
      ])
    })

    it('refuses pictures for a model that does not read them, without calling it', async () => {
      const fn = answering(answer)
      const llm = createPiLlm({ stream: fn, getModel: async () => blind })

      await expect(llm.structuredCall({ ...request, images: [picture] })).rejects.toThrow(
        'p/m does not read images'
      )
      expect(fn).not.toHaveBeenCalled()
    })

    it('says whether the chosen model reads images, with its name', async () => {
      const named = (model: Model<Api>) => ({ ...model, name: 'Claude' }) as Model<Api>
      const sees = createPiLlm({ stream: answering(answer), getModel: async () => named(reading) })
      const blinded = createPiLlm({ stream: answering(answer), getModel: async () => named(blind) })
      const none = createPiLlm({ stream: answering(answer), getModel: async () => undefined })

      expect(await sees.imageSupport()).toEqual({ supported: true, model: 'Claude' })
      expect(await blinded.imageSupport()).toEqual({ supported: false, model: 'Claude' })
      expect(await none.imageSupport()).toEqual({ supported: false, model: undefined })
    })
  })

  describe('progress', () => {
    const message = fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok', notes: [] }))
    const partial = message

    /** What the call reported while it ran, for the events the provider sent. */
    async function progressOf(events: AssistantMessageEvent[]): Promise<LlmProgress[]> {
      const seen: LlmProgress[] = []
      const llm = createPiLlm({
        stream: answering(message, events),
        getModel: async () => modelOf('anthropic-messages')
      })
      await llm.structuredCall({ ...request, onProgress: (progress) => seen.push(progress) })
      return seen
    }

    it('reports thinking, then writing, then checking, as the provider sends them', async () => {
      const seen = await progressOf([
        { type: 'start', partial },
        { type: 'thinking_start', contentIndex: 0, partial },
        { type: 'thinking_delta', contentIndex: 0, delta: 'Let me see', partial },
        { type: 'thinking_end', contentIndex: 0, content: 'Let me see', partial },
        { type: 'toolcall_start', contentIndex: 1, partial },
        { type: 'toolcall_delta', contentIndex: 1, delta: '{"verdict"', partial }
      ])

      expect(seen).toEqual([
        { type: 'thinking-start' },
        { type: 'thinking-delta', text: 'Let me see' },
        { type: 'writing' },
        { type: 'checking' }
      ])
    })

    it('reports each thinking block as it starts: two blocks, two thinking-start events', async () => {
      const seen = await progressOf([
        { type: 'thinking_start', contentIndex: 0, partial },
        { type: 'thinking_end', contentIndex: 0, content: 'First', partial },
        { type: 'thinking_start', contentIndex: 1, partial },
        { type: 'thinking_end', contentIndex: 1, content: 'Second', partial }
      ])

      expect(seen.filter((progress) => progress.type === 'thinking-start')).toHaveLength(2)
    })

    it('reports nothing before the end when the provider sends no thinking and no tool events', async () => {
      expect(await progressOf([{ type: 'start', partial }])).toEqual([{ type: 'checking' }])
    })

    it('reports writing once however many tool calls the response has', async () => {
      const seen = await progressOf([
        { type: 'toolcall_start', contentIndex: 0, partial },
        { type: 'toolcall_start', contentIndex: 1, partial }
      ])

      expect(seen.filter((progress) => progress.type === 'writing')).toHaveLength(1)
    })

    it('reports no checking for a response that failed', async () => {
      const seen: LlmProgress[] = []
      const llm = createPiLlm({
        stream: answering(fauxAssistantMessage([], { stopReason: 'error', errorMessage: 'rate limited' })),
        getModel: async () => modelOf('anthropic-messages')
      })

      await expect(
        llm.structuredCall({ ...request, onProgress: (progress) => seen.push(progress) })
      ).rejects.toThrow(/rate limited/)
      expect(seen).toEqual([])
    })
  })
})
