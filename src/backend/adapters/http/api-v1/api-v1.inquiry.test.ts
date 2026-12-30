import { describe, expect, it, vi } from 'vitest'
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
    expect(await result.json()).toEqual({
      available: true,
      progress: true,
      alternatives: true,
      proposalText: true,
      models: [],
      defaultModel: null
    })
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

  it('answers with cited numbered sources and the activity, and strips old markers from later prompts', async () => {
    const { send, calls } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({
            outcome: 'found',
            entries: [
              {
                title: 'tilde',
                url: 'https://www.rae.es/dpd/tilde',
                text: 'La tilde permite distinguir usos.',
                consultedAt: '10/03/2026'
              }
            ]
          })
        },
        calls: [{ name: 'read_rae_entry', input: { query: 'tilde' } }],
        answer: 'La norma lo pide [1] y [8].'
      }
    })
    const first = await send('POST', '/inquiries', start)
    expect(first.status).toBe(200)
    const body = (await first.json()) as {
      threadId: string
      answer: string
      sources: unknown[]
      activity: unknown[]
    }
    expect(body).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'La norma lo pide [1] y .',
      sources: [
        {
          number: 1,
          title: 'tilde',
          url: 'https://www.rae.es/dpd/tilde',
          kind: 'specialist',
          consultedAt: '10/03/2026',
          excerpt: 'La tilde permite distinguir usos.'
        }
      ],
      activity: [
        {
          tool: 'read_rae_entry',
          query: 'tilde',
          outcome: 'ok',
          durationMs: expect.any(Number)
        }
      ]
    })

    const next = await send('POST', '/inquiries', { threadId: body.threadId, question: '¿Y ahora?' })
    expect(next.status).toBe(200)
    expect(calls[1]?.prompt).not.toContain('[1]')
    expect(calls[1]?.prompt).toContain('La norma lo pide')
  })

  it('publishes the optional sources, activity and web suggestion of a reply in the OpenAPI document', async () => {
    const { send } = await setup()
    const doc = (await (await send('GET', '/openapi.json')).json()) as {
      components: {
        schemas: {
          InquiryReply: {
            required: string[]
            properties: Record<string, unknown>
          }
        }
      }
    }
    const reply = doc.components.schemas.InquiryReply
    expect(reply.required).toEqual(['threadId', 'answer'])
    expect(reply.properties).toHaveProperty('sources')
    expect(reply.properties).toHaveProperty('activity')
    expect(reply.properties).toHaveProperty('webSuggested')
    expect(reply.properties).toHaveProperty('steps')
    expect(reply.properties).toHaveProperty('elapsedMs')
  })

  it('accepts allowWeb only as the literal true on both request variants', async () => {
    const { send, calls } = await setup()
    for (const request of [
      { ...start, allowWeb: false },
      { ...start, allowWeb: 'true' },
      { threadId: DOC, question: 'Otra', allowWeb: false },
      { threadId: DOC, question: 'Otra', allowWeb: 1 }
    ]) {
      const refused = await send('POST', '/inquiries', request)
      expect(refused.status).toBe(400)
      expect(await refused.json()).toMatchObject({ code: 'validation_failed' })
    }
    expect(calls).toEqual([])
  })

  it('omits the web tool without allowWeb, keeps webSuggested when set, and never reaches the web source', async () => {
    const webSearch = vi.fn(async () => ({
      outcome: 'found' as const,
      hits: [{ title: 'Web', url: 'https://example.org/web', snippet: 'x' }]
    }))
    const { send, calls } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        webSource: { search: webSearch },
        calls: [],
        answer: 'No tengo fuente para eso.',
        webSuggested: true
      }
    })

    const result = await send('POST', '/inquiries', start)

    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'No tengo fuente para eso.',
      webSuggested: true
    })
    const call = calls[0] as unknown as { system: string; tools: { name: string }[] }
    expect(call.tools.map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry'])
    expect(call.system).toContain('La web abierta no está disponible para esta pregunta')
    expect(webSearch).not.toHaveBeenCalled()
  })

  it('offers the web tool with allowWeb, shares numbering and marks web sources', async () => {
    const webSearch = vi.fn(async () => ({
      outcome: 'found' as const,
      hits: [
        { title: 'Coma web', url: 'https://academia.org.mx/coma', snippet: 'Web repite.' },
        { title: 'Otra web', url: 'https://example.org/coma', snippet: 'Otra.' }
      ]
    }))
    const { send, calls } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({
            outcome: 'found',
            entries: [
              {
                title: 'coma',
                url: 'https://academia.org.mx/coma',
                text: 'Norma.'
              }
            ]
          })
        },
        webSource: { search: webSearch },
        calls: [
          { name: 'read_rae_entry', input: { query: 'coma' } },
          { name: 'search_web', input: { query: 'coma entre sujeto y verbo' } }
        ],
        answer: 'Según [1] y [2].'
      }
    })

    const first = await send('POST', '/inquiries', { ...start, allowWeb: true })

    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'Según [1] y [2].',
      sources: [
        {
          number: 1,
          title: 'coma',
          url: 'https://academia.org.mx/coma',
          kind: 'specialist',
          excerpt: 'Norma.'
        },
        {
          number: 2,
          title: 'Otra web',
          url: 'https://example.org/coma',
          kind: 'web',
          excerpt: 'Otra.'
        }
      ],
      activity: [
        {
          tool: 'read_rae_entry',
          query: 'coma',
          outcome: 'ok',
          durationMs: expect.any(Number)
        },
        {
          tool: 'search_web',
          query: 'coma entre sujeto y verbo',
          outcome: 'ok',
          durationMs: expect.any(Number)
        }
      ]
    })
    expect(webSearch).toHaveBeenCalledOnce()
    const call = calls[0] as unknown as { system: string; tools: { name: string }[] }
    expect(call.system).toContain('El autor permitió la web para esta pregunta')
    expect(call.tools.map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry', 'search_web'])
  })

  it('does not store the permission, so the next question starts without the web tool', async () => {
    const webSearch = vi.fn(async () => ({ outcome: 'not_found' as const }))
    const { send, calls } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        webSource: { search: webSearch },
        calls: [],
        answer: 'Sin fuentes.'
      }
    })
    const first = await send('POST', '/inquiries', { ...start, allowWeb: true })
    const { threadId } = (await first.json()) as { threadId: string }

    await send('POST', '/inquiries', { threadId, question: '¿Y ahora?' })

    expect(calls).toHaveLength(2)
    const names = (index: number) =>
      (calls[index] as unknown as { tools: { name: string }[] }).tools.map((tool) => tool.name)
    expect(names(0)).toContain('search_web')
    expect(names(1)).toEqual(['search_rae', 'read_rae_entry'])
    expect(webSearch).not.toHaveBeenCalled()
  })

  it('omits webSuggested when the web was allowed even if the model set it', async () => {
    const { send } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'Respuesta.',
        webSuggested: true
      }
    })

    const result = await send('POST', '/inquiries', { ...start, allowWeb: true })

    expect(await result.json()).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'Respuesta.'
    })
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

  it('offers web permission at the first external-evidence request without a model or tool call', async () => {
    const sourceSearch = vi.fn(async () => ({ outcome: 'not_found' as const }))
    const sourceEntry = vi.fn(async () => ({ outcome: 'not_found' as const }))
    const webSearch = vi.fn(async () => ({
      outcome: 'found' as const,
      hits: [{ title: 'Web', url: 'https://example.org/web', snippet: 'x' }]
    }))
    const { send, calls } = await setup({
      inquiry: {
        source: { search: sourceSearch, entry: sourceEntry },
        webSource: { search: webSearch },
        calls: [],
        answer: 'No debería llamarse.'
      }
    })

    for (const question of [
      'pero eso en los manuales de escritura no es redundancia?',
      'quiero una segunda opinión de internet',
      '¿Qué dicen las guías de estilo sobre la coma?',
      'Busca en internet si es redundancia',
      '¿Puedes buscar una segunda opinión en línea?'
    ]) {
      const result = await send('POST', '/inquiries', { ...start, question })
      expect(result.status).toBe(200)
      const body = (await result.json()) as { answer: string; webSuggested?: boolean }
      expect(body).toEqual({
        threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
        answer: expect.any(String),
        webSuggested: true
      })
      expect(body.answer.trim().length).toBeGreaterThan(0)
    }
    expect(calls).toEqual([])
    expect(sourceSearch).not.toHaveBeenCalled()
    expect(sourceEntry).not.toHaveBeenCalled()
    expect(webSearch).not.toHaveBeenCalled()
  })

  it('keeps normal and negative questions on the model path and the offer scoped to the current question', async () => {
    const sourceSearch = vi.fn(async () => ({ outcome: 'not_found' as const }))
    const sourceEntry = vi.fn(async () => ({ outcome: 'not_found' as const }))
    const webSearch = vi.fn(async () => ({
      outcome: 'found' as const,
      hits: [{ title: 'Web', url: 'https://example.org/web', snippet: 'x' }]
    }))
    const { send, calls } = await setup({
      inquiry: {
        source: { search: sourceSearch, entry: sourceEntry },
        webSource: { search: webSearch },
        calls: [],
        answer: 'Respuesta del modelo.'
      }
    })

    const negatives = [
      'Why this deletion?',
      '¿Es redundancia decir «subir para arriba»?',
      'En internet dicen que eso no es redundancia',
      'Vi en internet que los manuales de escritura dicen que es redundancia.',
      'En el manual de estilo que te pasé dice que eso no es redundancia, ¿es cierto?',
      'No busques en internet, ¿es redundancia?',
      'No consultes los manuales de escritura; respóndeme con lo que sabes'
    ]
    for (const question of negatives) {
      const result = await send('POST', '/inquiries', { ...start, question })
      expect(result.status).toBe(200)
      expect(await result.json()).toEqual({
        threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
        answer: 'Respuesta del modelo.'
      })
    }
    expect(calls).toHaveLength(negatives.length)

    const offered = await send('POST', '/inquiries', {
      ...start,
      question: 'quiero una segunda opinión de internet',
      surrounding: { before: 'Los manuales de escritura dicen algo.', after: 'Busca en internet.' }
    })
    const { threadId } = (await offered.json()) as { threadId: string }
    expect(calls).toHaveLength(negatives.length)

    const declined = await send('POST', '/inquiries', {
      threadId,
      question: 'No busques en internet; ¿es redundancia decir «subir para arriba»?'
    })
    expect(declined.status).toBe(200)
    expect(await declined.json()).toEqual({ threadId, answer: 'Respuesta del modelo.' })
    expect(calls).toHaveLength(negatives.length + 1)
    const names = (calls[negatives.length] as unknown as { tools: { name: string }[] }).tools.map(
      (tool) => tool.name
    )
    expect(names).toEqual(['search_rae', 'read_rae_entry'])
    expect(webSearch).not.toHaveBeenCalled()
  })

  it('uses the web tool on the granted question and tells the model to prioritize it', async () => {
    const webSearch = vi.fn(async () => ({
      outcome: 'found' as const,
      hits: [
        {
          title: 'Manual de estilo',
          url: 'https://example.org/estilo',
          snippet: 'La redundancia es válida en diálogos.'
        }
      ]
    }))
    const { send, calls } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        webSource: { search: webSearch },
        calls: [{ name: 'search_web', input: { query: 'redundancia en manuales de escritura' } }],
        answer: 'Según [1].'
      }
    })

    const result = await send('POST', '/inquiries', {
      ...start,
      question: 'quiero una segunda opinión de internet',
      allowWeb: true
    })

    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({
      threadId: expect.stringMatching(/^[a-f0-9-]{36}$/),
      answer: 'Según [1].',
      sources: [
        {
          number: 1,
          title: 'Manual de estilo',
          url: 'https://example.org/estilo',
          kind: 'web',
          excerpt: 'La redundancia es válida en diálogos.'
        }
      ],
      activity: [
        {
          tool: 'search_web',
          query: 'redundancia en manuales de escritura',
          outcome: 'ok',
          durationMs: expect.any(Number)
        }
      ]
    })
    expect(webSearch).toHaveBeenCalledOnce()
    const call = calls[0] as unknown as { system: string; tools: { name: string }[] }
    expect(call.tools.map((tool) => tool.name)).toEqual(['search_rae', 'read_rae_entry', 'search_web'])
    expect(call.system).toContain('prioriza `search_web`')
    expect(call.system).toContain('no respondas solo con la RAE')
  })

  it('uses the existing no_model problem without calling Pi', async () => {
    const { send, calls } = await setup({ model: null })
    const result = await send('POST', '/inquiries', start)
    expect(result.status).toBe(409)
    expect(await result.json()).toMatchObject({ code: 'no_model' })
    expect(calls).toEqual([])
  })
})
