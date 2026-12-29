import { describe, expect, it } from 'vitest'
import { DOC, useApiV1 } from './__tests__/harness'

/** A first question about a deletion. */
const start = {
  question: 'Why this deletion?',
  card: {
    id: '0123456789abcdef',
    type: 'track-change',
    category: 'Style',
    severity: 'low',
    context: 'A quiet lake.',
    anchor: 'quiet',
    suggestedText: '',
    justification: 'Avoid repetition.'
  },
  surrounding: { before: 'A quiet evening.', after: 'Nothing stirred.' }
}

describe('API v1 editorial inquiries', { timeout: 30000 }, () => {
  const setup = useApiV1()

  it('advertises support without selecting a model or sending a question', async () => {
    const { send, calls } = await setup({ model: null })
    const result = await send('GET', '/inquiries/availability')
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({ available: true })
    expect(result.headers.get('cache-control')).toBe('no-store')
    expect(calls).toEqual([])
  })

  it('pins separate excerpts, reuses only completed turns and leaves documents untouched', async () => {
    const { send, calls, documentRows } = await setup()
    const before = documentRows()
    const first = await send('POST', '/inquiries', start)
    expect(first.status).toBe(200)
    const body = (await first.json()) as { threadId: string; answer: string }
    expect(body).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'The adjective repeats.'
    })
    const other = await send('POST', '/inquiries', {
      ...start,
      question: 'Other thread',
      surrounding: { before: 'Separate paragraph', after: '' }
    })
    expect(other.status).toBe(200)
    expect(((await other.json()) as { threadId: string }).threadId).not.toBe(body.threadId)
    const next = await send('POST', '/inquiries', { threadId: body.threadId, question: 'Can I keep it?' })
    expect(next.status).toBe(200)
    expect(await next.json()).toEqual(body)
    expect(calls).toHaveLength(3)
    const prompt = calls[2]?.prompt
    for (const text of [
      start.surrounding.before,
      start.surrounding.after,
      start.card.justification,
      start.question,
      body.answer,
      'Can I keep it?'
    ])
      expect(prompt).toContain(text)
    expect(prompt).not.toContain('Separate paragraph')
    expect(calls[2]?.step).toBe('editorial-inquiry')
    expect(documentRows()).toEqual(before)
  })

  it('rejects extra context, substituted snapshots, blank questions, and unknown threads before Pi', async () => {
    const { send, calls } = await setup()
    for (const request of [
      { ...start, question: '  ' },
      { ...start, history: [] },
      { ...start, threadId: DOC },
      { ...start, card: { ...start.card, document: 'extra' } },
      { ...start, surrounding: { ...start.surrounding, document: 'extra' } }
    ]) {
      const refused = await send('POST', '/inquiries', request)
      expect(refused.status).toBe(400)
      expect(await refused.json()).toMatchObject({ code: 'validation_failed' })
    }
    const missing = await send('POST', '/inquiries', { question: 'Continue?', threadId: DOC })
    expect(missing.status).toBe(404)
    expect(await missing.json()).toMatchObject({ code: 'not_found' })
    expect(calls).toEqual([])
  })

  it('uses the existing no_model problem without calling Pi', async () => {
    const { send, calls } = await setup({ model: null })
    const result = await send('POST', '/inquiries', start)
    expect(result.status).toBe(409)
    expect(await result.json()).toMatchObject({ code: 'no_model' })
    expect(calls).toEqual([])
  })
})
