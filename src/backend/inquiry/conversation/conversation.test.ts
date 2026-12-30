import { describe, expect, it, vi } from 'vitest'
import { ProgressTracker } from '../../analysis/analysis-progress'
import type { InquiryProgressState } from '../progress'
import { createConversation } from './conversation'
import type { InquiryAnswer, InquiryCallOptions, InquirySource, InquiryThread } from './conversation.types'

/** A first question about a deletion. */
const start = {
  question: 'Is this necessary?',
  card: {
    id: '0123456789abcdef',
    type: 'track-change' as const,
    category: 'Style',
    context: 'A blue boat.',
    anchor: 'blue',
    suggestedText: '',
    justification: 'Concise.'
  },
  surrounding: { before: 'Lake.', after: 'Dusk.' }
}

/** A conversation over a fake store and a fake model, both succeeding unless a test says otherwise. */
function setup(options?: Parameters<typeof createConversation>[3]) {
  const append = vi.fn(() => true)
  const get = vi.fn<(id: string) => InquiryThread | undefined>()
  const ask = vi.fn<
    (
      thread: InquiryThread,
      question: string,
      signal?: AbortSignal,
      allowWeb?: boolean,
      options?: InquiryCallOptions
    ) => Promise<InquiryAnswer>
  >(async () => ({ answer: 'Keep it.' }))
  const converse = createConversation({ get, append }, async () => ({ ready: true }), ask, options)
  return { append, get, ask, converse }
}

/** The progress records of one question. */
const STEP_RECORDS: InquiryProgressState = [
  { key: 'read', kind: 'read_card', state: 'ok', startedAt: 1, endedAt: 2 },
  { key: 'answer', kind: 'write_answer', state: 'ok', startedAt: 2, endedAt: 3 }
]
/** The API steps of one question. */
const STEPS = [
  { kind: 'read_card' as const, state: 'ok' as const, durationMs: 1 },
  { kind: 'write_answer' as const, state: 'ok' as const, durationMs: 1 }
]

/** A cited source of a turn. */
const SOURCE: InquirySource = {
  number: 1,
  title: 'tilde',
  url: 'https://www.rae.es/dpd/tilde',
  kind: 'specialist'
}

/** The tool activity of a turn. */
const ACTIVITY = [{ tool: 'read_rae_entry', query: 'tilde', outcome: 'ok' as const, durationMs: 5 }]

describe('Editorial conversation', () => {
  it('does not persist a failed or canceled call, including a provider that returns after cancellation', async () => {
    const { ask, append, converse } = setup()
    ask.mockRejectedValueOnce(new Error('provider failed'))
    await expect(converse(start)).rejects.toThrow('provider failed')
    const controller = new AbortController()
    ask.mockImplementationOnce(async () => {
      controller.abort()
      return { answer: 'Late.' }
    })
    await expect(converse(start, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(append).not.toHaveBeenCalled()
  })

  it('refuses a stale reply instead of returning it as the persisted next turn', async () => {
    const { get, append, converse } = setup()
    const { question, ...context } = start
    const thread = { id: 'thread', context, turns: [{ question, answer: 'Yes.' }] }
    get.mockReturnValue(thread)
    append.mockReturnValue(false)
    await expect(converse({ threadId: thread.id, question: 'Why?' })).rejects.toMatchObject({
      code: 'conflict'
    })
    expect(append).toHaveBeenCalledWith(thread, { question: 'Why?', answer: 'Keep it.' })
  })

  it('keeps cited sources and activity inside the turn and returns them in the reply', async () => {
    const { get, append, ask, converse } = setup()
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    ask.mockResolvedValueOnce({ answer: 'Sí [1].', sources: [SOURCE], activity: ACTIVITY })

    expect(await converse({ threadId: thread.id, question: 'Why?' })).toEqual({
      threadId: 'thread',
      answer: 'Sí [1].',
      sources: [SOURCE],
      activity: ACTIVITY
    })
    expect(append).toHaveBeenCalledWith(thread, {
      question: 'Why?',
      answer: 'Sí [1].',
      sources: [SOURCE],
      activity: ACTIVITY
    })
  })

  it('omits sources and activity when they are empty, so today’s reply and turn stay the same', async () => {
    const { get, append, ask, converse } = setup()
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    ask.mockResolvedValueOnce({ answer: 'No.', sources: [], activity: [] })

    expect(await converse({ threadId: thread.id, question: 'Why?' })).toEqual({
      threadId: 'thread',
      answer: 'No.'
    })
    expect(append).toHaveBeenCalledWith(thread, { question: 'Why?', answer: 'No.' })
  })

  it('passes allowWeb per question without storing it, and keeps webSuggested only when the web was not allowed', async () => {
    const { get, append, ask, converse } = setup()
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    ask.mockResolvedValueOnce({ answer: 'Sin fuente.', webSuggested: true })

    expect(await converse({ threadId: thread.id, question: 'Primera', allowWeb: true })).toEqual({
      threadId: 'thread',
      answer: 'Sin fuente.'
    })
    expect(ask).toHaveBeenLastCalledWith(thread, 'Primera', undefined, true)
    expect(append).toHaveBeenLastCalledWith(thread, {
      question: 'Primera',
      answer: 'Sin fuente.'
    })

    ask.mockResolvedValueOnce({ answer: 'Sin fuente.', webSuggested: true })
    expect(await converse({ threadId: thread.id, question: 'Otra' })).toEqual({
      threadId: 'thread',
      answer: 'Sin fuente.',
      webSuggested: true
    })
    expect(ask).toHaveBeenLastCalledWith(thread, 'Otra', undefined, false)
    expect(append).toHaveBeenLastCalledWith(thread, {
      question: 'Otra',
      answer: 'Sin fuente.',
      webSuggested: true
    })
  })

  it('passes a per-question model to the ask only and refuses one not usable', async () => {
    const { ask, append, get, converse } = setup({ models: async () => [{ id: 'p/usable' }] })
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    ask.mockResolvedValueOnce({ answer: 'Ok.' })

    await converse({ threadId: thread.id, question: 'Why?', model: 'p/usable' })

    expect(ask).toHaveBeenLastCalledWith(thread, 'Why?', undefined, false, { model: 'p/usable' })

    await expect(
      converse({ threadId: thread.id, question: 'Why?', model: 'p/missing' })
    ).rejects.toMatchObject({ code: 'no_model' })
    expect(ask).toHaveBeenCalledTimes(1)
    expect(append).toHaveBeenCalledTimes(1)
  })

  it('passes the question model without requiring the global model when it is usable', async () => {
    const append = vi.fn(() => true)
    const get = vi.fn(() => ({
      id: 'thread',
      context: { card: start.card, surrounding: start.surrounding },
      turns: []
    }))
    const ask = vi.fn(async (): Promise<InquiryAnswer> => ({ answer: 'Ok.' }))
    const converse = createConversation(
      { get, append },
      async () => ({ ready: false, reason: 'No model.' }),
      ask,
      { models: async () => [{ id: 'p/usable' }] }
    )

    await expect(
      converse({ threadId: 'thread', question: 'Why?', model: 'p/usable' })
    ).resolves.toMatchObject({
      answer: 'Ok.'
    })
  })

  it('writes live steps under the progress id, returns and stores the final steps, and removes the progress', async () => {
    const tracker = new ProgressTracker<InquiryProgressState>(() => 0)
    const { ask, append, get, converse } = setup({ progress: tracker })
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    let seen: InquiryProgressState | null = null
    ask.mockImplementationOnce(async (...args) => {
      const options = args[4] as InquiryCallOptions | undefined
      options?.onProgress?.(STEP_RECORDS)
      seen = tracker.of('progress-12345678')
      return { answer: 'Sí.', steps: STEPS, elapsedMs: 123 }
    })

    const reply = await converse({ threadId: thread.id, question: 'Why?', progressId: 'progress-12345678' })

    expect(seen).toEqual(STEP_RECORDS)
    expect(tracker.of('progress-12345678')).toBeNull()
    expect(reply).toEqual({ threadId: 'thread', answer: 'Sí.', steps: STEPS, elapsedMs: 123 })
    expect(append).toHaveBeenCalledWith(thread, {
      question: 'Why?',
      answer: 'Sí.',
      steps: STEPS,
      elapsedMs: 123
    })
  })

  it('removes the progress of a failed or aborted question and stores nothing', async () => {
    const tracker = new ProgressTracker<InquiryProgressState>(() => 0)
    const { ask, append, get, converse } = setup({ progress: tracker })
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    ask.mockImplementationOnce(async (...args) => {
      const options = args[4] as InquiryCallOptions | undefined
      options?.onProgress?.(STEP_RECORDS)
      throw new Error('falló')
    })

    await expect(
      converse({ threadId: thread.id, question: 'Why?', progressId: 'progress-12345678' })
    ).rejects.toThrow('falló')
    expect(tracker.of('progress-12345678')).toBeNull()
    expect(append).not.toHaveBeenCalled()
  })

  it('does not ask for steps when no progress id was sent', async () => {
    const { ask, get, converse } = setup()
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    ask.mockResolvedValueOnce({ answer: 'No.', steps: STEPS, elapsedMs: 99 })

    expect(await converse({ threadId: thread.id, question: 'Why?' })).toEqual({
      threadId: 'thread',
      answer: 'No.'
    })
    expect(ask).toHaveBeenLastCalledWith(thread, 'Why?', undefined, false)
  })

  it('refuses a question model when no usable model list is available and keeps progress without a store', async () => {
    const { get, ask, converse } = setup()
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)

    await expect(converse({ threadId: thread.id, question: 'Why?', model: 'p/any' })).rejects.toMatchObject({
      code: 'no_model'
    })
    expect(ask).not.toHaveBeenCalled()

    ask.mockResolvedValueOnce({ answer: 'No steps.', steps: [] })
    const reply = await converse({ threadId: thread.id, question: 'Why?', progressId: 'progress-no-store' })
    expect(reply).toEqual({
      threadId: 'thread',
      answer: 'No steps.',
      steps: [],
      elapsedMs: expect.any(Number)
    })

    ask.mockResolvedValueOnce({ answer: 'Without steps.' })
    expect(
      await converse({ threadId: thread.id, question: 'Why?', progressId: 'progress-no-steps' })
    ).toEqual({
      threadId: 'thread',
      answer: 'Without steps.'
    })
  })

  it('keeps the first question progress untouched while a second question uses the same id', async () => {
    const tracker = new ProgressTracker<InquiryProgressState>(() => 0)
    const { ask, get, converse } = setup({ progress: tracker })
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    let releaseFirst!: () => void
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve
    })
    let notifyStarted!: () => void
    const firstStarted = new Promise<void>((resolve) => {
      notifyStarted = resolve
    })
    const otherRecords: InquiryProgressState = [
      { key: 'other', kind: 'read_card', state: 'ok', startedAt: 5, endedAt: 6 }
    ]
    const otherSteps = [{ kind: 'read_card' as const, state: 'ok' as const, durationMs: 1 }]
    ask.mockImplementationOnce(async (...args) => {
      const options = args[4] as InquiryCallOptions | undefined
      options?.onProgress?.(STEP_RECORDS)
      notifyStarted()
      await firstGate
      return { answer: 'Primera.', steps: STEPS, elapsedMs: 10 }
    })
    ask.mockImplementationOnce(async (...args) => {
      const options = args[4] as InquiryCallOptions | undefined
      options?.onProgress?.(otherRecords)
      return { answer: 'Segunda.', steps: otherSteps, elapsedMs: 5 }
    })

    const first = converse({ threadId: thread.id, question: 'Uno', progressId: 'progress-shared-1' })
    await firstStarted
    expect(tracker.of('progress-shared-1')).toEqual(STEP_RECORDS)

    const second = await converse({ threadId: thread.id, question: 'Dos', progressId: 'progress-shared-1' })
    expect(second.steps).toEqual(otherSteps)
    expect(tracker.of('progress-shared-1')).toEqual(STEP_RECORDS)

    releaseFirst()
    await first
    expect(tracker.of('progress-shared-1')).toBeNull()
  })

  it('refuses as no_model when the chosen model stops being usable before the call', async () => {
    const { ask, get, converse } = setup({ models: async () => [{ id: 'p/gone' }] })
    const context = { card: start.card, surrounding: start.surrounding }
    const thread = { id: 'thread', context, turns: [] }
    get.mockReturnValue(thread)
    ask.mockRejectedValueOnce(new Error('Model p/gone is not available'))

    await expect(converse({ threadId: thread.id, question: 'Why?', model: 'p/gone' })).rejects.toMatchObject({
      code: 'no_model'
    })
  })

  it('claims the progress id before awaiting readiness so a second question cannot take it', async () => {
    const tracker = new ProgressTracker<InquiryProgressState>(() => 0)
    const append = vi.fn(() => true)
    const get = vi.fn(() => ({
      id: 'thread',
      context: { card: start.card, surrounding: start.surrounding },
      turns: []
    }))
    let releaseReady!: () => void
    const readyGate = new Promise<{ ready: true }>((resolve) => {
      releaseReady = () => resolve({ ready: true })
    })
    let notifySecond!: () => void
    const secondStarted = new Promise<void>((resolve) => {
      notifySecond = resolve
    })
    let releaseSecond!: () => void
    const secondGate = new Promise<void>((resolve) => {
      releaseSecond = resolve
    })
    let duringSecond: InquiryProgressState | null = null
    let call = 0
    const ask = vi.fn(async (...args) => {
      call += 1
      const options = args[4] as InquiryCallOptions | undefined
      if (call === 1) {
        options?.onProgress?.(STEP_RECORDS)
        duringSecond = tracker.of('progress-slow-001')
        notifySecond()
        await secondGate
        return { answer: 'Dos.', steps: STEPS, elapsedMs: 2 }
      }
      return { answer: 'Uno.', steps: STEPS, elapsedMs: 1 }
    })
    const converseDirect = createConversation({ get, append }, () => readyGate, ask, {
      progress: tracker,
      models: async () => [{ id: 'p/m' }]
    })

    const first = converseDirect({ ...start, progressId: 'progress-slow-001' })
    await Promise.resolve()
    const second = converseDirect({
      threadId: 'thread',
      question: 'Dos',
      progressId: 'progress-slow-001',
      model: 'p/m'
    })
    await secondStarted
    expect(duringSecond).toBeNull()
    releaseSecond()
    await second
    releaseReady()
    await first
    expect(tracker.of('progress-slow-001')).toBeNull()
  })

  it('releases the progress id when readiness or the model check refuses the question', async () => {
    const tracker = new ProgressTracker<InquiryProgressState>(() => 0)
    const append = vi.fn(() => true)
    const get = vi.fn(() => undefined)
    let ready = false
    let models: { id: string }[] = []
    let duringAsk: InquiryProgressState | null = null
    let expectedId = 'progress-release-1'
    const ask = vi.fn(async (...args) => {
      const options = args[4] as InquiryCallOptions | undefined
      options?.onProgress?.(STEP_RECORDS)
      duringAsk = tracker.of(expectedId)
      return { answer: 'Sí.', steps: STEPS, elapsedMs: 1 }
    })
    const converseDirect = createConversation(
      { get, append },
      async () => (ready ? { ready: true } : { ready: false, reason: 'Sin modelo.' }),
      ask,
      { progress: tracker, models: async () => models }
    )

    await expect(
      converseDirect({ ...start, progressId: 'progress-release-1', model: 'p/m' })
    ).rejects.toMatchObject({ code: 'no_model' })
    models = [{ id: 'p/m' }]
    await expect(
      converseDirect({ ...start, progressId: 'progress-release-1', model: 'p/m' })
    ).resolves.toMatchObject({ answer: 'Sí.' })
    expect(duringAsk).toEqual(STEP_RECORDS)

    ready = true
    duringAsk = null
    expectedId = 'progress-release-2'
    await expect(converseDirect({ ...start, progressId: 'progress-release-2' })).resolves.toMatchObject({
      answer: 'Sí.'
    })
    expect(duringAsk).toEqual(STEP_RECORDS)
  })
})
