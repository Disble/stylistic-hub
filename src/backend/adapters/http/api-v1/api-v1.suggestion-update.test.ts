import { describe, expect, it } from 'vitest'
import { DOCUMENT_FEEDBACK_AGENT_INSTRUCTIONS } from '../../../feedback/prompts/document-feedback-agent.prompt'
import { DOC, useApiV1 } from './__tests__/harness'

/** The suggestion the fake correction model makes for CHUNK. */
const INITIAL = 'personas mayores'

/** A question about one suggestion. */
const START = {
  question: '¿Está bien?',
  card: {
    id: '0123456789abcdef',
    type: 'track-change',
    category: 'Style',
    severity: 'low',
    context: 'Una laguna tranquila.',
    anchor: 'tranquila',
    suggestedText: 'quieta',
    justification: 'Evita la repetición.'
  },
  surrounding: { before: 'Una laguna tranquila.', after: 'Nada se movía.' }
}

describe('API v1 suggestion update, proposal text and origin', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  /** Runs one analysis through the API and returns its id and suggestion id. */
  async function analyzed(api: Awaited<ReturnType<typeof setup>>) {
    const started = await api.send('POST', `/documents/${DOC}/analyses`, {
      genre: 'general',
      chunks: [{ id: '0', text: 'Huérfana, sin techo, ni persona mayores que cuidaran de ella.' }]
    })
    const { id: analysisId } = (await started.json()) as { id: string }
    const analysis = await api.settleProfile(`/analyses/${analysisId}`)
    const suggestionId = (analysis['chunks'] as { suggestions: { id: string }[] }[])[0]?.suggestions[0]?.id
    return { analysisId, suggestionId: suggestionId as string }
  }

  it.each([
    ['accept', 'alternative'],
    ['reject', 'author']
  ] as const)(
    'stores a proposal with the decision on %s, uses the final text in the profile prompt and metrics, and keeps the initial suggestion',
    async (action, origin) => {
      const api = await setup({ recordAnalysis: true })
      const { analysisId, suggestionId } = await analyzed(api)
      const text = 'personas mayores todavía'

      const submitted = await api.send('POST', '/feedback', {
        suggestionId,
        action,
        comment: 'Prefiero esta redacción.',
        proposal: { text, origin },
        consulted: true
      })

      expect(submitted.status).toBe(202)
      const created = (await submitted.json()) as { id: string }
      expect(created).toMatchObject({ suggestionId, action, proposal: { text, origin }, consulted: true })
      expect(await api.settle(`/feedback/${created.id}`)).toMatchObject({
        suggestionId,
        action,
        status: 'completed',
        proposal: { text, origin },
        consulted: true
      })

      const prompt = api.calls.find((call) => call.system === DOCUMENT_FEEDBACK_AGENT_INSTRUCTIONS)?.prompt
      expect(prompt).toContain(`"suggestedText": "${text}"`)
      expect(prompt).not.toContain(`"suggestedText": "${INITIAL}"`)

      const analysis = (await (await api.send('GET', `/analyses/${analysisId}`)).json()) as {
        chunks: { suggestions: { suggestedText?: string }[] }[]
      }
      expect(analysis.chunks[0]?.suggestions[0]?.suggestedText).toBe(INITIAL)

      const list = (await (await api.send('GET', '/observability/suggestions')).json()) as {
        items: { id: string; decision: string; body: { suggestedText?: string } }[]
      }
      expect(list.items.find((item) => item.id === suggestionId)).toMatchObject({
        decision: action,
        body: { suggestedText: text }
      })
      const detail = (await (await api.send('GET', `/observability/analyses/${analysisId}`)).json()) as {
        suggestions: { id: string; decision: string; body: { suggestedText?: string } }[]
      }
      expect(detail.suggestions.find((item) => item.id === suggestionId)).toMatchObject({
        decision: action,
        body: { suggestedText: text }
      })
    }
  )

  it.each(['accept', 'reject'] as const)(
    'keeps using the initial suggestion on %s without a proposal',
    async (action) => {
      const api = await setup({ recordAnalysis: true })
      const { suggestionId } = await analyzed(api)

      const submitted = await api.send('POST', '/feedback', {
        suggestionId,
        action,
        comment: 'Está bien así.',
        consulted: true
      })

      expect(submitted.status).toBe(202)
      const created = (await submitted.json()) as { id: string }
      expect(created).not.toHaveProperty('proposal')
      expect(created).toMatchObject({ consulted: true })
      const settled = await api.settle(`/feedback/${created.id}`)
      expect(settled).not.toHaveProperty('proposal')
      expect(settled).toMatchObject({ consulted: true })

      const prompt = api.calls.find((call) => call.system === DOCUMENT_FEEDBACK_AGENT_INSTRUCTIONS)?.prompt
      expect(prompt).toContain(`"suggestedText": "${INITIAL}"`)

      const list = (await (await api.send('GET', '/observability/suggestions')).json()) as {
        items: { id: string; body: { suggestedText?: string } }[]
      }
      expect(list.items.find((item) => item.id === suggestionId)?.body.suggestedText).toBe(INITIAL)
    }
  )

  it.each([
    ['a proposal without origin', { text: 'otra', origin: undefined }],
    ['a proposal without text', { text: undefined, origin: 'author' }],
    ['an unknown origin', { text: 'otra', origin: 'model' }],
    ['a text over 16000 characters', { text: 'x'.repeat(16001), origin: 'author' }],
    ['an unknown proposal field', { text: 'otra', origin: 'author', extra: true }]
  ])('refuses feedback with %s and starts nothing', async (_name, proposal) => {
    const api = await setup()
    const { suggestionId } = await analyzed(api)

    const response = await api.send('POST', '/feedback', {
      suggestionId,
      action: 'accept',
      proposal
    })

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'validation_failed' })
    expect(api.calls.filter((call) => call.system === DOCUMENT_FEEDBACK_AGENT_INSTRUCTIONS)).toEqual([])
  })

  it('refuses an unknown field of the feedback request', async () => {
    const api = await setup()
    const { suggestionId } = await analyzed(api)

    const response = await api.send('POST', '/feedback', {
      suggestionId,
      action: 'accept',
      extra: true
    })

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'validation_failed' })
  })
})

describe('API v1 inquiry availability and follow-up currentText', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  const inquiry = {
    source: {
      search: async () => ({ outcome: 'not_found' as const }),
      entry: async () => ({ outcome: 'not_found' as const })
    },
    calls: [],
    answer: 'Respuesta.'
  }

  it('announces proposalText with the usable models', async () => {
    const withModels = await setup({ inquiry })
    const listed = await withModels.send('GET', '/inquiries/availability')
    expect(await listed.json()).toMatchObject({
      available: true,
      progress: true,
      alternatives: true,
      proposalText: true
    })
  })

  it('announces proposalText when the usable models cannot be listed', async () => {
    const withoutModels = await setup({ inquiry, failInquiryModels: true })
    const fallback = await withoutModels.send('GET', '/inquiries/availability')
    expect(await fallback.json()).toEqual({
      available: true,
      progress: true,
      alternatives: true,
      proposalText: true
    })
  })

  it('passes currentText to the investigator on a follow-up without changing the stored first card', async () => {
    const api = await setup({ inquiry })

    const first = await api.send('POST', '/inquiries', START)
    expect(first.status).toBe(200)
    const { threadId } = (await first.json()) as { threadId: string }

    const withCurrent = await api.send('POST', '/inquiries', {
      threadId,
      question: '¿Y con esta?',
      currentText: 'serena'
    })
    expect(withCurrent.status).toBe(200)
    const prompt = JSON.parse(api.calls[1]?.prompt ?? '') as Record<string, unknown>
    expect(prompt).toMatchObject({
      currentText: 'serena',
      context: { card: { suggestedText: 'quieta' } }
    })
    expect(api.inquiries.get(threadId)?.context.card.suggestedText).toBe('quieta')

    const withoutCurrent = await api.send('POST', '/inquiries', {
      threadId,
      question: '¿Y así?'
    })
    expect(withoutCurrent.status).toBe(200)
    expect(JSON.parse(api.calls[2]?.prompt ?? '')).toEqual({
      context: api.inquiries.get(threadId)?.context,
      turns: api.inquiries.get(threadId)?.turns.slice(0, 2),
      question: '¿Y así?'
    })
  })

  it.each([
    ['a first question with currentText', { ...START, currentText: 'serena' }],
    [
      'a follow-up currentText over 16000 characters',
      { threadId: DOC, question: '¿Y?', currentText: 'x'.repeat(16001) }
    ],
    ['an unknown field', { threadId: DOC, question: '¿Y?', extra: true }]
  ])('refuses %s without calling the model', async (_name, body) => {
    const api = await setup({ inquiry })

    const response = await api.send('POST', '/inquiries', body)

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'validation_failed' })
    expect(api.calls).toEqual([])
  })
})
