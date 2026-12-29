import { describe, expect, it, vi } from 'vitest'
import { createConversation } from './conversation'
import type { InquiryThread } from './conversation.types'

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
  const ask = vi.fn(async () => 'Keep it.')
  const converse = createConversation({ get, append }, async () => ({ ready: true }), ask)
  return { append, get, ask, converse }
}

describe('Editorial conversation', () => {
  it('does not persist a failed or canceled call, including a provider that returns after cancellation', async () => {
    const { ask, append, converse } = setup()
    ask.mockRejectedValueOnce(new Error('provider failed'))
    await expect(converse(start)).rejects.toThrow('provider failed')
    const controller = new AbortController()
    ask.mockImplementationOnce(async () => {
      controller.abort()
      return 'Late.'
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
})
