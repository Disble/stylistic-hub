import { createAssistantMessageEventStream, fauxAssistantMessage, fauxToolCall } from '@earendil-works/pi-ai'
import type { Api, AssistantMessage, AssistantMessageEventStream, Model } from '@earendil-works/pi-ai'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { LlmTool } from '../../../ports/llm'
import type { Span } from '../../../ports/recorder'
import { createPiLlm } from './pi-llm'
import type { StreamFn } from './pi-llm.types'

/** The answer shape the tests ask for. */
const schema = z.object({ answer: z.string() })
/** A model whose provider has no faster tier. */
const model = { id: 'claude-opus-5-5', name: 'Opus', api: 'anthropic-messages', provider: 'anthropic' }
/** A model whose provider has a faster tier. */
const codex = { id: 'gpt-6.1-sol', name: 'Sol', api: 'openai-codex-responses', provider: 'openai-codex' }

/** What the provider says it used and billed, as Pi reports it. */
function usage(input: number, output: number, total: number): AssistantMessage['usage'] {
  return {
    input,
    output,
    cacheRead: 0,
    cacheWrite: 0,
    reasoning: 0,
    totalTokens: input + output,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total }
  }
}

/** A response that plays `message`, as Pi's stream does. */
function playing(message: AssistantMessage) {
  const response = createAssistantMessageEventStream()
  const failed = message.stopReason === 'error' || message.stopReason === 'aborted'
  response.push(
    failed
      ? { type: 'error', reason: message.stopReason as 'error' | 'aborted', error: message }
      : { type: 'done', reason: 'stop', message }
  )
  return response
}

/** An adapter over a scripted sequence of responses that keeps every span it records in `spans`. */
function recording(answers: AssistantMessage[]) {
  const spans: Span[] = []
  const calls: number[] = []
  const stream = vi.fn<StreamFn>(() => {
    const answer = answers[calls.length]
    calls.push(calls.length)
    if (!answer) throw new Error(`Unexpected model request ${calls.length}`)
    return playing(answer)
  })
  const llm = createPiLlm({
    stream,
    getModel: async () => model as unknown as Model<Api>,
    log: () => {},
    recorder: { recordSpan: async (span) => void spans.push(span) }
  })
  return { llm, spans }
}

/** A tool call response with the given usage and response id. */
function calling(name: string, args: Record<string, string>, use: AssistantMessage['usage'], id: string) {
  return {
    ...fauxAssistantMessage(fauxToolCall(name, args), { stopReason: 'toolUse' }),
    usage: use,
    responseId: id
  }
}

describe('createPiLlm, tool call recording', () => {
  it('records every model attempt with step, tokens and cost, and each tool call as a local span', async () => {
    const { llm, spans } = recording([
      calling('lookup', { term: 'uno' }, usage(100, 20, 0.01), 'resp-1'),
      calling('submit', { answer: 'Listo.' }, usage(200, 30, 0.02), 'resp-2')
    ])
    const tool: LlmTool<{ term: string }> = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({ term: z.string() }),
      run: async () => ({ found: 'uno' })
    }

    const result = await llm.callWithTools({
      system: 'You are an editor.',
      prompt: 'Check this text.',
      schema,
      tools: [tool],
      step: 'editorial-inquiry',
      trace: { analysisId: 'a1', chunkId: 'c0', part: 1, documentKey: 'doc-1' }
    })

    expect(result.answer).toEqual({ answer: 'Listo.' })
    const models = spans.filter((span) => span.kind === 'model')
    expect(models).toHaveLength(2)
    expect(models[0]).toMatchObject({
      kind: 'model',
      step: 'editorial-inquiry',
      analysisId: 'a1',
      chunkId: 'c0',
      part: 1,
      documentKey: 'doc-1',
      provider: 'anthropic',
      model: 'claude-opus-5-5',
      responseId: 'resp-1',
      inputTokens: 100,
      outputTokens: 20,
      cost: 0.01
    })
    expect(models[1]).toMatchObject({
      kind: 'model',
      step: 'editorial-inquiry',
      analysisId: 'a1',
      responseId: 'resp-2',
      inputTokens: 200,
      outputTokens: 30,
      cost: 0.02,
      output: '{"answer":"Listo."}'
    })
    const locals = spans.filter((span) => span.kind === 'local')
    expect(locals).toHaveLength(1)
    expect(locals[0]).toMatchObject({
      kind: 'local',
      step: 'editorial-inquiry',
      analysisId: 'a1',
      chunkId: 'c0',
      part: 1,
      documentKey: 'doc-1',
      input: '{"term":"uno"}',
      output: '{"found":"uno"}',
      error: null
    })
    expect(Date.parse(locals[0]?.endedAt ?? '')).toBeGreaterThanOrEqual(
      Date.parse(locals[0]?.startedAt ?? '')
    )
  })

  it('records a tool that throws as a local span with its input and error', async () => {
    const { llm, spans } = recording([
      calling('lookup', { term: 'uno' }, usage(100, 20, 0.01), 'resp-1'),
      calling('submit', { answer: 'Sin fuente.' }, usage(200, 30, 0.02), 'resp-2')
    ])
    const tool: LlmTool<{ term: string }> = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({ term: z.string() }),
      run: async () => {
        throw new Error('fuente caída')
      }
    }

    await llm.callWithTools({
      system: 'You are an editor.',
      prompt: 'Check this text.',
      schema,
      tools: [tool],
      step: 'editorial-inquiry'
    })

    const local = spans.find((span) => span.kind === 'local')
    expect(local).toMatchObject({
      kind: 'local',
      step: 'editorial-inquiry',
      input: '{"term":"uno"}',
      output: null,
      error: 'fuente caída'
    })
  })

  it('records each model attempt and each tool call once on a fast-tier retry with tools', async () => {
    const spans: Span[] = []
    const failure = fauxAssistantMessage([], { stopReason: 'error', errorMessage: '429 rate limited' })
    const answers = [
      failure,
      calling('lookup', { term: 'uno' }, usage(100, 20, 0.01), 'resp-1'),
      calling('submit', { answer: 'Listo.' }, usage(200, 30, 0.02), 'resp-2')
    ]
    let calls = 0
    const stream = vi.fn<StreamFn>(() => playing(answers[calls++] ?? failure))
    const llm = createPiLlm({
      stream,
      getModel: async () => codex as unknown as Model<Api>,
      fastMode: () => true,
      log: () => {},
      recorder: { recordSpan: async (span) => void spans.push(span) }
    })
    const tool: LlmTool<{ term: string }> = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({ term: z.string() }),
      run: async () => ({ found: 'uno' })
    }

    const result = await llm.callWithTools({
      system: 'You are an editor.',
      prompt: 'Check this text.',
      schema,
      tools: [tool]
    })

    expect(result.answer).toEqual({ answer: 'Listo.' })
    expect(result.toolCalls).toHaveLength(1)
    expect(spans.filter((span) => span.kind === 'model').map((span) => span.fastTier)).toEqual([
      true,
      false,
      false
    ])
    expect(spans.filter((span) => span.kind === 'local')).toHaveLength(1)
  })

  it('records no span when the stream throws before finishing, matching structuredCall', async () => {
    const spans: Span[] = []
    const broken = () =>
      ({
        [Symbol.asyncIterator]() {
          return {
            next: async () => {
              throw new Error('stream broke')
            }
          }
        },
        result: async () => {
          throw new Error('stream broke')
        }
      }) as unknown as AssistantMessageEventStream
    const llm = createPiLlm({
      stream: broken,
      getModel: async () => model as unknown as Model<Api>,
      log: () => {},
      recorder: { recordSpan: async (span) => void spans.push(span) }
    })
    const tool: LlmTool = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({}),
      run: async () => undefined
    }

    await expect(llm.structuredCall({ system: 's', prompt: 'p', schema })).rejects.toThrow('stream broke')
    await expect(llm.callWithTools({ system: 's', prompt: 'p', schema, tools: [tool] })).rejects.toThrow(
      'stream broke'
    )
    expect(spans).toEqual([])
  })

  it('records the model a question named for itself, not the step default', async () => {
    const spans: Span[] = []
    const named = { id: 'gpt-6.1-sol', name: 'Sol', api: 'openai-codex-responses', provider: 'openai-codex' }
    const stream = vi.fn<StreamFn>(() =>
      playing(calling('submit', { answer: 'Listo.' }, usage(10, 5, 0.01), 'resp-named'))
    )
    const modelFor = vi.fn(async () => model as unknown as Model<Api>)
    const modelById = vi.fn(async (id: string) =>
      id === 'openai-codex/gpt-6.1-sol' ? (named as unknown as Model<Api>) : undefined
    )
    const llm = createPiLlm({
      stream,
      getModel: async () => model as unknown as Model<Api>,
      modelFor,
      modelById,
      recorder: { recordSpan: async (span) => void spans.push(span) }
    })
    const tool: LlmTool = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({}),
      run: async () => undefined
    }

    await llm.callWithTools({
      system: 'You are an editor.',
      prompt: 'Check this text.',
      schema,
      tools: [tool],
      step: 'editorial-inquiry',
      model: 'openai-codex/gpt-6.1-sol'
    })

    expect(modelFor).not.toHaveBeenCalled()
    expect(modelById).toHaveBeenCalledWith('openai-codex/gpt-6.1-sol')
    expect(spans.find((span) => span.kind === 'model')).toMatchObject({
      provider: 'openai-codex',
      model: 'gpt-6.1-sol'
    })
  })
})
