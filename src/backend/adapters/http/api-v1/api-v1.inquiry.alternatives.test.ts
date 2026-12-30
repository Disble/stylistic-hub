import { describe, expect, it } from 'vitest'
import { DOC, useApiV1 } from './__tests__/harness'

/** A first question about a deletion. */
const start = {
  question: '¿Alternativas?',
  card: {
    id: '0123456789abcdef',
    type: 'track-change',
    category: 'Style',
    severity: 'low',
    context: 'A quiet lake.',
    anchor: 'quiet',
    suggestedText: 'still',
    justification: 'Avoid repetition.'
  },
  surrounding: { before: 'A quiet evening.', after: 'Nothing stirred.' }
}

/** A first question about a comment with no suggested wording. */
const commentStart = {
  ...start,
  card: {
    id: '0123456789abcdef',
    type: 'comment-only',
    category: 'Style',
    context: 'A quiet lake.',
    anchor: 'quiet',
    original: 'quiet',
    justification: 'Avoid repetition.'
  }
}

/** The options the fake model offers. */
const ALTERNATIVES = {
  title: 'Opciones',
  options: [{ intent: 'Más breve.', text: 'calm' }]
}

describe('API v1 editorial inquiries, alternatives', { timeout: 30000 }, () => {
  const setup = useApiV1()

  it('accepts alternatives only as literal true on both request variants', async () => {
    const { send, calls } = await setup()
    for (const request of [
      { ...start, alternatives: false },
      { ...start, alternatives: 'true' },
      { ...start, alternatives: 1 },
      { ...start, alternatives: null },
      { threadId: DOC, question: 'Otra', alternatives: false },
      { threadId: DOC, question: 'Otra', alternatives: 'true' },
      { threadId: DOC, question: 'Otra', alternatives: 1 },
      { threadId: DOC, question: 'Otra', alternatives: null }
    ]) {
      const refused = await send('POST', '/inquiries', request)
      expect(refused.status).toBe(400)
      expect(await refused.json()).toMatchObject({ code: 'validation_failed' })
    }
    expect(calls).toEqual([])
  })

  it('answers with alternatives on the first question and follow-up, stores them and sends them back', async () => {
    const { send, calls, inquiries } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'Respuesta.',
        alternatives: ALTERNATIVES
      }
    })

    const first = await send('POST', '/inquiries', { ...start, alternatives: true })

    expect(first.status).toBe(200)
    const firstBody = (await first.json()) as { threadId: string; answer: string; alternatives: unknown }
    expect(firstBody).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'Respuesta.',
      alternatives: ALTERNATIVES
    })
    expect(calls[0]?.system).toContain('`alternatives`')
    expect(inquiries.get(firstBody.threadId)?.turns[0]).toEqual({
      question: start.question,
      answer: 'Respuesta.',
      alternatives: ALTERNATIVES
    })

    const next = await send('POST', '/inquiries', {
      threadId: firstBody.threadId,
      question: '¿Y la segunda?',
      alternatives: true
    })

    expect(next.status).toBe(200)
    expect(await next.json()).toEqual({
      threadId: firstBody.threadId,
      answer: 'Respuesta.',
      alternatives: ALTERNATIVES
    })
    const prompt = JSON.parse(calls[1]?.prompt ?? '') as { turns: Record<string, unknown>[] }
    expect(prompt.turns[0]).toEqual({
      question: start.question,
      answer: 'Respuesta.',
      alternatives: ALTERNATIVES
    })
    expect(inquiries.get(firstBody.threadId)?.turns[1]).toEqual({
      question: '¿Y la segunda?',
      answer: 'Respuesta.',
      alternatives: ALTERNATIVES
    })
  })

  it('keeps today’s system, schema, turn and reply without the flag even if the model submits options', async () => {
    const { send, calls, inquiries } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'Respuesta.',
        alternatives: ALTERNATIVES
      }
    })

    const first = await send('POST', '/inquiries', start)
    expect(first.status).toBe(200)
    const firstBody = (await first.json()) as { threadId: string }
    expect(firstBody).toEqual({ threadId: expect.any(String), answer: 'Respuesta.' })
    const { threadId } = firstBody

    const next = await send('POST', '/inquiries', { threadId, question: '¿Y ahora?' })
    expect(next.status).toBe(200)
    expect(await next.json()).toEqual({ threadId, answer: 'Respuesta.' })
    expect(calls[0]?.system).not.toContain('`alternatives`')
    expect(calls[0]?.schema.parse({ answer: 'Sí.', alternatives: ALTERNATIVES })).toEqual({
      answer: 'Sí.'
    })
    expect(inquiries.get(threadId)?.turns).toEqual([
      { question: start.question, answer: 'Respuesta.' },
      { question: '¿Y ahora?', answer: 'Respuesta.' }
    ])
  })

  it('cleans the options of a comment-only card', async () => {
    const { send } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'Respuesta.',
        alternatives: {
          title: 'Opciones',
          options: [
            { intent: 'Igual al original.', text: 'quiet' },
            { intent: 'Vacía.', text: ' ' },
            { intent: 'Válida.', text: 'A quiet lake.' },
            { intent: 'Repetida.', text: 'A quiet lake.' }
          ]
        }
      }
    })

    const cleaned = await send('POST', '/inquiries', { ...commentStart, alternatives: true })
    expect(cleaned.status).toBe(200)
    expect(await cleaned.json()).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'Respuesta.',
      alternatives: { title: 'Opciones', options: [{ intent: 'Válida.', text: 'A quiet lake.' }] }
    })
  })

  it('omits alternatives when every option is dropped', async () => {
    const { send } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'Respuesta.',
        alternatives: {
          title: 'Opciones',
          options: [
            { intent: 'Igual al sugerido.', text: 'still' },
            { intent: 'Vacía.', text: '' }
          ]
        }
      }
    })
    const omitted = await send('POST', '/inquiries', { ...start, alternatives: true })
    expect(omitted.status).toBe(200)
    expect(await omitted.json()).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'Respuesta.'
    })
  })

  it('never carries alternatives in the early web-consent reply', async () => {
    const { send, calls } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'No debería llamarse.',
        alternatives: ALTERNATIVES
      }
    })

    const offered = await send('POST', '/inquiries', {
      ...start,
      question: 'quiero una segunda opinión de internet',
      alternatives: true
    })

    expect(offered.status).toBe(200)
    expect(await offered.json()).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: expect.any(String),
      webSuggested: true
    })
    expect(calls).toEqual([])
  })
})
