import { describe, expect, it, vi } from 'vitest'
import { createConversation } from './conversation'
import type { InquiryAnswer, InquiryCallOptions, InquiryThread } from './conversation.types'

/** The first question about a deletion. */
const start = {
  question: '¿Alternativas?',
  card: {
    id: '0123456789abcdef',
    type: 'track-change' as const,
    category: 'Style',
    context: 'A quiet lake.',
    anchor: 'quiet',
    suggestedText: 'still',
    justification: 'Concise.'
  },
  surrounding: { before: 'Lake.', after: 'Dusk.' }
}

/** The alternatives one answer offers. */
const ALTERNATIVES = {
  title: 'Opciones',
  options: [{ intent: 'Más breve.', text: 'calm' }]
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

describe('Editorial conversation, alternatives', () => {
  it('passes alternatives only with the flag, beside the model, and stores and returns them', async () => {
    const { ask, append, get, converse } = setup({ models: async () => [{ id: 'p/usable' }] })
    const thread: InquiryThread = {
      id: 'thread',
      context: { card: start.card, surrounding: start.surrounding },
      turns: []
    }
    get.mockReturnValue(thread)
    ask.mockResolvedValueOnce({ answer: 'Sí.', alternatives: ALTERNATIVES })

    expect(await converse({ threadId: thread.id, question: '¿Por qué?', alternatives: true })).toEqual({
      threadId: 'thread',
      answer: 'Sí.',
      alternatives: ALTERNATIVES
    })
    expect(ask).toHaveBeenLastCalledWith(thread, '¿Por qué?', undefined, false, { alternatives: true })
    expect(append).toHaveBeenLastCalledWith(thread, {
      question: '¿Por qué?',
      answer: 'Sí.',
      alternatives: ALTERNATIVES
    })

    ask.mockResolvedValueOnce({ answer: 'Sí.', alternatives: ALTERNATIVES })
    await converse({
      threadId: thread.id,
      question: '¿Por qué?',
      model: 'p/usable',
      alternatives: true
    })
    expect(ask).toHaveBeenLastCalledWith(thread, '¿Por qué?', undefined, false, {
      model: 'p/usable',
      alternatives: true
    })
  })

  it('keeps today’s call, turn and reply without the flag even if the model returns options', async () => {
    const { ask, append, get, converse } = setup()
    const thread: InquiryThread = {
      id: 'thread',
      context: { card: start.card, surrounding: start.surrounding },
      turns: []
    }
    get.mockReturnValue(thread)
    ask.mockResolvedValueOnce({ answer: 'Sí.', alternatives: ALTERNATIVES })

    expect(await converse({ threadId: thread.id, question: '¿Por qué?' })).toEqual({
      threadId: 'thread',
      answer: 'Sí.'
    })
    expect(ask).toHaveBeenLastCalledWith(thread, '¿Por qué?', undefined, false)
    expect(append).toHaveBeenLastCalledWith(thread, { question: '¿Por qué?', answer: 'Sí.' })
  })
})
