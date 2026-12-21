import { createAssistantMessageEventStream, fauxAssistantMessage, fauxToolCall } from '@earendil-works/pi-ai'
import type { Api, AssistantMessage, AssistantMessageEvent, Model } from '@earendil-works/pi-ai'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { Span } from '../../../ports/recorder'
import { createPiLlm } from './pi-llm'
import type { StreamFn } from './pi-llm.types'

/** The answer shape the tests ask for. */
const schema = z.object({ verdict: z.enum(['ok', 'fix']) })
/** A correction request with that answer schema. */
const request = { system: 'You are an editor.', prompt: 'Check this text.', schema, step: 'correction' }

/** What the provider says it used and billed, as Pi reports it. */
const usage: AssistantMessage['usage'] = {
  input: 1200,
  output: 340,
  cacheRead: 1000,
  cacheWrite: 50,
  reasoning: 70,
  totalTokens: 2590,
  cost: { input: 0.004, output: 0.005, cacheRead: 0.0003, cacheWrite: 0.0002, total: 0.0095 }
}
/** A response that submits an answer and reports that usage. */
const answer: AssistantMessage = {
  ...fauxAssistantMessage(fauxToolCall('submit', { verdict: 'ok' })),
  usage,
  responseId: 'resp-1'
}
/** A response the provider failed. */
const failure = fauxAssistantMessage([], { stopReason: 'error', errorMessage: '529 overloaded' })

/** A model whose provider has no faster tier. */
const opus = { id: 'claude-opus-5-5', name: 'Opus', api: 'anthropic-messages', provider: 'anthropic' }
/** A model whose provider has a faster tier. */
const codex = { id: 'gpt-6.1-sol', name: 'Sol', api: 'openai-codex-responses', provider: 'openai-codex' }

/** A response that plays `events` and ends with `message`, as Pi's stream does. */
function playing(message: AssistantMessage, events: AssistantMessageEvent[] = []) {
  const response = createAssistantMessageEventStream()
  for (const event of events) response.push(event)
  response.push(
    message.stopReason === 'error'
      ? { type: 'error', reason: 'error', error: message }
      : { type: 'done', reason: 'stop', message }
  )
  return response
}

/** An adapter over `stream` and `model` that keeps every span it records in `spans`. */
function recording(stream: StreamFn, model: object, fastMode = false) {
  const spans: Span[] = []
  const llm = createPiLlm({
    stream,
    getModel: async () => model as Model<Api>,
    fastMode: () => fastMode,
    log: () => {},
    recorder: { recordSpan: async (span) => void spans.push(span) }
  })
  return { llm, spans }
}

describe('createPiLlm, recording', () => {
  it('leaves one span per request with what the provider reported, what was sent and what came back', async () => {
    const { llm, spans } = recording(() => playing(answer), opus)

    await llm.structuredCall({
      ...request,
      trace: { analysisId: 'a1', chunkId: 'c0', part: 2, documentKey: 'doc-1' }
    })

    expect(spans).toHaveLength(1)
    expect(spans[0]).toMatchObject({
      analysisId: 'a1',
      chunkId: 'c0',
      part: 2,
      documentKey: 'doc-1',
      step: 'correction',
      kind: 'model',
      provider: 'anthropic',
      model: 'claude-opus-5-5',
      fastTier: false,
      responseId: 'resp-1',
      stopReason: 'stop',
      inputTokens: 1200,
      outputTokens: 340,
      cacheReadTokens: 1000,
      cacheWriteTokens: 50,
      reasoningTokens: 70,
      cost: 0.0095,
      inputCost: 0.004,
      outputCost: 0.005,
      cacheReadCost: 0.0003,
      cacheWriteCost: 0.0002,
      system: 'You are an editor.\n\nAnswer only by calling the submit tool.',
      input: 'Check this text.',
      output: '{"verdict":"ok"}'
    })
    expect(spans[0]?.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(Date.parse(spans[0]?.endedAt ?? '')).toBeGreaterThanOrEqual(Date.parse(spans[0]?.startedAt ?? ''))
  })

  it('sends a recorded system text that already carries the submit instruction as it is, and adds it to any other', async () => {
    const recorded = 'You are an editor.\n\nAnswer only by calling the submit tool.'
    const stream = vi.fn<StreamFn>(() => playing(answer))
    const { llm } = recording(stream, opus)

    await llm.structuredCall({ ...request, system: recorded })
    await llm.structuredCall(request)
    await llm.structuredCall({
      ...request,
      system: 'Keep this note: Answer only by calling the submit tool. Then edit.'
    })

    expect(stream.mock.calls.map(([, context]) => context.systemPrompt)).toEqual([
      recorded,
      'You are an editor.\n\nAnswer only by calling the submit tool.',
      'Keep this note: Answer only by calling the submit tool. Then edit.\n\nAnswer only by calling the submit tool.'
    ])
  })

  it('records whether pictures went with the request', async () => {
    const vision = { ...opus, input: ['text', 'image'] }
    const { llm, spans } = recording(() => playing(answer), vision)

    await llm.structuredCall(request)
    await llm.structuredCall({ ...request, images: [{ mimeType: 'image/png', data: 'AA==' }] })

    expect(spans.map((span) => span.images)).toEqual([false, true])
  })

  it('leaves two spans when the fast request fails and the call is sent again', async () => {
    const stream = vi
      .fn<StreamFn>()
      .mockImplementationOnce(() => playing(failure))
      .mockImplementation(() => playing(answer))
    const { llm, spans } = recording(stream, codex, true)

    await llm.structuredCall(request)

    expect(spans.map(({ fastTier, stopReason, error }) => ({ fastTier, stopReason, error }))).toEqual([
      { fastTier: true, stopReason: 'error', error: '529 overloaded' },
      { fastTier: false, stopReason: 'stop', error: null }
    ])
  })

  it('leaves the span of a request that failed, with its error and no output, and the call still fails', async () => {
    const { llm, spans } = recording(() => playing(failure), opus)

    await expect(llm.structuredCall(request)).rejects.toThrow('529 overloaded')

    expect(spans).toHaveLength(1)
    expect(spans[0]).toMatchObject({ stopReason: 'error', error: '529 overloaded' })
    expect(spans[0]?.output).toBeNull()
  })

  it('notes when the response started arriving, and nothing when the provider sent only the end', async () => {
    const partial = answer
    const streamed = recording(
      () =>
        playing(answer, [
          { type: 'start', partial },
          { type: 'toolcall_start', contentIndex: 0, partial }
        ]),
      opus
    )
    const silent = recording(() => playing(answer, [{ type: 'start', partial }]), opus)

    await streamed.llm.structuredCall(request)
    await silent.llm.structuredCall(request)

    const [span] = streamed.spans
    const timeOf = (instant: string | null | undefined) => Date.parse(instant ?? '')
    const firstToken = timeOf(span?.firstTokenAt)
    expect(firstToken).toBeGreaterThanOrEqual(timeOf(span?.startedAt))
    expect(firstToken).toBeLessThanOrEqual(timeOf(span?.endedAt))
    expect(silent.spans[0]?.firstTokenAt).toBeNull()
  })

  it('gives the same prompt version to requests whose fixed text is equal, and another when it changes', async () => {
    const { llm, spans } = recording(() => playing(answer), opus)
    const fixed = { ...request, fixedPrompt: 'Correct the part below.' }

    await llm.structuredCall({ ...fixed, prompt: 'Correct the part below.\nFirst part.' })
    await llm.structuredCall({ ...fixed, prompt: 'Correct the part below.\nSecond part.' })
    await llm.structuredCall({ ...fixed, system: 'You are a proofreader.' })
    await llm.structuredCall({ ...fixed, fixedPrompt: 'Correct the part below, briefly.' })
    await llm.structuredCall({ ...fixed, schema: z.object({ verdict: z.string() }) })

    const [first, second, otherSystem, otherPrompt, otherSchema] = spans.map((span) => span.promptVersion)
    expect(first).toMatch(/^[0-9a-f]{12}$/)
    expect(second).toBe(first)
    expect(new Set([first, otherSystem, otherPrompt, otherSchema]).size).toBe(4)
  })
})
