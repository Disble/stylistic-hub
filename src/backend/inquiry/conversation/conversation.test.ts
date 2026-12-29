import { describe, expect, it, vi } from 'vitest'
import { createConversation } from './conversation'
import type { InquiryAnswer, InquirySource, InquiryThread } from './conversation.types'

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
function setup() {
  const append = vi.fn(() => true)
  const get = vi.fn<(id: string) => InquiryThread | undefined>()
  const ask = vi.fn(async (): Promise<InquiryAnswer> => ({ answer: 'Keep it.' }))
  const converse = createConversation({ get, append }, async () => ({ ready: true }), ask)
  return { append, get, ask, converse }
}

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
})
