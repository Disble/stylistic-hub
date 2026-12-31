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

/** The first-question request shape the server published before `progressId` and `model` existed. */
const publishedSnapshot = {
  type: 'object',
  properties: {
    question: { type: 'string', minLength: 1, maxLength: 4000 },
    card: {
      oneOf: [
        {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^[0-9a-f]{16}$/i' },
            context: { type: 'string', minLength: 1, maxLength: 16000 },
            anchor: { type: 'string', minLength: 1, maxLength: 16000 },
            original: { type: 'string', maxLength: 16000 },
            justification: { type: 'string', maxLength: 16000 },
            category: { type: 'string', minLength: 1, maxLength: 256 },
            severity: { type: 'string', enum: ['low', 'medium', 'high'] },
            type: { type: 'string', enum: ['track-change'] },
            suggestedText: { type: 'string', maxLength: 16000 }
          },
          required: ['id', 'context', 'anchor', 'justification', 'category', 'type', 'suggestedText'],
          additionalProperties: false
        },
        {
          type: 'object',
          properties: {
            id: { type: 'string', pattern: '^[0-9a-f]{16}$/i' },
            context: { type: 'string', minLength: 1, maxLength: 16000 },
            anchor: { type: 'string', minLength: 1, maxLength: 16000 },
            original: { type: 'string', maxLength: 16000 },
            justification: { type: 'string', maxLength: 16000 },
            category: { type: 'string', minLength: 1, maxLength: 256 },
            severity: { type: 'string', enum: ['low', 'medium', 'high'] },
            type: { type: 'string', enum: ['comment-only'] }
          },
          required: ['id', 'context', 'anchor', 'justification', 'category', 'type'],
          additionalProperties: false
        }
      ]
    },
    surrounding: {
      type: 'object',
      properties: {
        before: { type: 'string', maxLength: 16000 },
        after: { type: 'string', maxLength: 16000 }
      },
      required: ['before', 'after'],
      additionalProperties: false
    },
    allowWeb: { type: 'boolean', enum: [true] }
  },
  required: ['question', 'card', 'surrounding'],
  additionalProperties: false
}

/** The follow-up request shape the server published before `progressId` and `model` existed. */
const publishedFollowUp = {
  type: 'object',
  properties: {
    question: { type: 'string', minLength: 1, maxLength: 4000 },
    threadId: { type: 'string', format: 'uuid' },
    allowWeb: { type: 'boolean', enum: [true] }
  },
  required: ['question', 'threadId'],
  additionalProperties: false
}

describe('API v1 editorial inquiries, progress, model choice and fidelity', { timeout: 30000 }, () => {
  const setup = useApiV1()

  it('advertises the default model and the usable models of signed-in providers', async () => {
    const models = [
      { id: 'opencode-go/deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash', provider: 'OpenCode Go' },
      { id: 'anthropic/claude-opus-5-5', name: 'Claude Opus 5.5', provider: 'Anthropic' }
    ]
    const { send } = await setup({
      models,
      defaultModel: 'anthropic/claude-opus-5-5'
    })

    const result = await send('GET', '/inquiries/availability')

    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('no-store')
    expect(await result.json()).toEqual({
      available: true,
      progress: true,
      alternatives: true,
      proposalText: true,
      models,
      defaultModel: 'anthropic/claude-opus-5-5'
    })
  })

  it('uses a model for one question only and refuses one that is not usable', async () => {
    const models = [
      { id: 'opencode-go/deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash' },
      { id: 'anthropic/claude-opus-5-5', name: 'Claude Opus 5.5' }
    ]
    const { send, calls } = await setup({ models })
    const before = await (await send('GET', '/pipeline')).json()

    const first = await send('POST', '/inquiries', {
      ...start,
      model: 'anthropic/claude-opus-5-5'
    })
    expect(first.status).toBe(200)
    const { threadId } = (await first.json()) as { threadId: string }
    expect((calls[0] as { model?: string }).model).toBe('anthropic/claude-opus-5-5')

    const next = await send('POST', '/inquiries', { threadId, question: '¿Y ahora?' })
    expect(next.status).toBe(200)
    expect((calls[1] as { model?: string }).model).toBeUndefined()

    const refused = await send('POST', '/inquiries', {
      threadId,
      question: 'Otra',
      model: 'nope/missing'
    })
    expect(refused.status).toBe(409)
    expect(await refused.json()).toMatchObject({ code: 'no_model' })
    expect(calls).toHaveLength(2)
    expect(await (await send('GET', '/pipeline')).json()).toEqual(before)
  })

  it('validates progressId on both request variants and returns the progress route empty for unknown ids', async () => {
    const { send, calls } = await setup()
    for (const request of [
      { ...start, progressId: 'short' },
      { ...start, progressId: 'bad_value-with-16-chars' },
      { threadId: DOC, question: 'Otra', progressId: 'x'.repeat(65) },
      { ...start, model: 'm'.repeat(201) },
      { threadId: DOC, question: 'Otra', model: 'm'.repeat(201) }
    ]) {
      const refused = await send('POST', '/inquiries', request)
      expect(refused.status).toBe(400)
      expect(await refused.json()).toMatchObject({ code: 'validation_failed' })
    }
    const valid = 'progress-0000-001'
    const empty = await send('GET', `/inquiries/progress/${valid}`)
    expect(empty.status).toBe(200)
    expect(empty.headers.get('cache-control')).toBe('no-store')
    expect(await empty.json()).toEqual({ steps: [] })
    expect(calls).toEqual([])
  })

  it('reports live steps under the progress id, stores them with the turn and removes them when done', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    const source = {
      search: async () => ({ outcome: 'not_found' as const }),
      entry: async () => {
        await gate
        return {
          outcome: 'found' as const,
          entries: [
            {
              title: 'tilde',
              url: 'https://www.rae.es/dpd/tilde',
              text: 'La tilde permite distinguir usos.'
            }
          ]
        }
      }
    }
    const { send, inquiries } = await setup({
      inquiry: {
        source,
        calls: [{ name: 'read_rae_entry', input: { query: 'tilde' } }],
        answer: 'La norma lo pide [1].'
      }
    })
    const progressId = 'progress-live-001'
    const pending = send('POST', '/inquiries', { ...start, progressId })

    let live: { steps: { kind: string; state: string; durationMs: number; query?: string }[] } = {
      steps: []
    }
    for (let i = 0; i < 100; i += 1) {
      live = (await (await send('GET', `/inquiries/progress/${progressId}`)).json()) as typeof live
      if (live.steps.some((step) => step.kind === 'read_rae_entry' && step.state === 'running')) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    expect(live.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: expect.any(Number) },
      {
        kind: 'read_rae_entry',
        state: 'running',
        durationMs: expect.any(Number),
        query: 'tilde'
      }
    ])
    expect(typeof live.steps[1]?.durationMs).toBe('number')

    release()
    const response = await pending
    expect(response.status).toBe(200)
    const reply = (await response.json()) as {
      threadId: string
      elapsedMs: number
      steps: { kind: string; state: string; durationMs: number; query?: string; result?: string }[]
    }
    expect(reply.steps).toEqual([
      { kind: 'read_card', state: 'ok', durationMs: expect.any(Number) },
      {
        kind: 'read_rae_entry',
        state: 'ok',
        durationMs: expect.any(Number),
        query: 'tilde',
        result: 'tilde'
      },
      { kind: 'write_answer', state: 'ok', durationMs: expect.any(Number) }
    ])
    expect(reply.steps.every((step) => ['ok', 'error'].includes(step.state))).toBe(true)
    const sum = reply.steps.reduce((total, step) => total + step.durationMs, 0)
    expect(typeof reply.elapsedMs).toBe('number')
    expect(reply.elapsedMs).toBe(sum)
    expect(inquiries.get(reply.threadId)?.turns[0]).toMatchObject({
      steps: reply.steps,
      elapsedMs: reply.elapsedMs
    })
    const after = await send('GET', `/inquiries/progress/${progressId}`)
    expect(after.headers.get('cache-control')).toBe('no-store')
    expect(await after.json()).toEqual({ steps: [] })
  })

  it('answers quota and connection problems with fixed details, keeps overload and rate limits generic and removes progress', async () => {
    const failures = [
      {
        code: 'quota',
        status: 429,
        progressId: 'progress-quota-01',
        detail: 'The model provider’s quota or usage limit is exhausted.',
        message: 'The model request failed: 429 {"type":"GoUsageLimitError"} at C:/secret/provider-cache'
      },
      {
        code: 'connection',
        status: 502,
        progressId: 'progress-connection-1',
        detail: 'The hub could not reach the model provider, or the connection dropped.',
        message:
          'The model request failed: fetch failed: connect ECONNREFUSED 127.0.0.1:443 at C:/secret/provider-cache'
      },
      {
        code: undefined,
        status: undefined,
        progressId: 'progress-overloaded-1',
        detail: undefined,
        message: 'The model request failed: 500 overloaded at C:/secret/provider-cache',
        expected: '500 overloaded'
      },
      {
        code: undefined,
        status: undefined,
        progressId: 'progress-rate-limit',
        detail: undefined,
        message: 'The model request failed: 429 rate limit exceeded at C:/secret/provider-cache',
        expected: 'rate limit exceeded'
      }
    ] as const
    const { send } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'No.',
        throws: (index) => new Error(failures[index]?.message ?? 'unexpected failure')
      }
    })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      for (const failure of failures) {
        const request = send('POST', '/inquiries', { ...start, progressId: failure.progressId })
        if (failure.code === undefined) {
          await expect(request).rejects.toThrow(failure.expected)
        } else {
          const response = await request
          const body = (await response.json()) as { detail: string }
          expect(response.status).toBe(failure.status)
          expect(body).toMatchObject({ code: failure.code, status: failure.status, detail: failure.detail })
          expect(JSON.stringify(body)).not.toContain('C:/secret/provider-cache')
        }
        expect(await (await send('GET', `/inquiries/progress/${failure.progressId}`)).json()).toEqual({
          steps: []
        })
      }
      expect(logged.mock.calls.flat().map(String).join(' ')).toContain('C:/secret/provider-cache')
    } finally {
      logged.mockRestore()
    }
  })

  it('keeps two questions apart with their own progress ids and steps', async () => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    const source = {
      search: async () => {
        await gate
        return { outcome: 'not_found' as const }
      },
      entry: async () => {
        await gate
        return { outcome: 'not_found' as const }
      }
    }
    const { send } = await setup({
      inquiry: {
        source,
        calls: [],
        callsFor: (index) =>
          index === 0
            ? [{ name: 'read_rae_entry', input: { query: 'uno' } }]
            : [{ name: 'search_rae', input: { query: 'dos' } }],
        answer: 'Sin fuentes.'
      }
    })
    const firstId = 'progress-first-01'
    const secondId = 'progress-second-1'
    const first = send('POST', '/inquiries', { ...start, progressId: firstId })
    let firstLive: { steps: { kind: string; state: string; query?: string }[] } = { steps: [] }
    for (let i = 0; i < 100; i += 1) {
      firstLive = (await (await send('GET', `/inquiries/progress/${firstId}`)).json()) as typeof firstLive
      if (firstLive.steps.some((step) => step.state === 'running')) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    const second = send('POST', '/inquiries', { ...start, progressId: secondId })
    let secondLive: { steps: { kind: string; state: string; query?: string }[] } = { steps: [] }
    for (let i = 0; i < 100; i += 1) {
      secondLive = (await (await send('GET', `/inquiries/progress/${secondId}`)).json()) as typeof secondLive
      if (secondLive.steps.some((step) => step.state === 'running')) break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }

    expect(firstLive.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'read_rae_entry', state: 'running', query: 'uno' })
      ])
    )
    expect(secondLive.steps).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'search_rae', state: 'running', query: 'dos' })
      ])
    )
    expect(firstLive.steps.some((step) => step.kind === 'search_rae')).toBe(false)
    expect(secondLive.steps.some((step) => step.kind === 'read_rae_entry')).toBe(false)

    release()
    const firstReply = (await (await first).json()) as {
      steps: { kind: string }[]
      elapsedMs: number
    }
    const secondReply = (await (await second).json()) as {
      steps: { kind: string }[]
      elapsedMs: number
    }
    expect(typeof firstReply.elapsedMs).toBe('number')
    expect(typeof secondReply.elapsedMs).toBe('number')
    expect(firstReply.steps.map((step) => step.kind)).toEqual(['read_card', 'read_rae_entry', 'write_answer'])
    expect(secondReply.steps.map((step) => step.kind)).toEqual(['read_card', 'search_rae', 'write_answer'])
  })

  it('marks a web search blocked by the limit as an error step and leaks no provider text', async () => {
    const webSearch = vi.fn(async () => ({
      outcome: 'found' as const,
      hits: [{ title: 'Web', url: 'https://example.org/web', snippet: 'Texto' }]
    }))
    const { send } = await setup({
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        webSource: { search: webSearch },
        calls: [
          { name: 'search_web', input: { query: 'q1' } },
          { name: 'search_web', input: { query: 'q2' } },
          { name: 'search_web', input: { query: 'q3' } },
          { name: 'search_web', input: { query: 'q4' } }
        ],
        answer: 'Respuesta.'
      }
    })

    const response = await send('POST', '/inquiries', {
      ...start,
      allowWeb: true,
      progressId: 'progress-web-limit'
    })
    expect(response.status).toBe(200)
    const reply = (await response.json()) as {
      elapsedMs: number
      steps: { kind: string; state: string; result?: string }[]
    }
    expect(typeof reply.elapsedMs).toBe('number')
    const webSteps = reply.steps.filter((step) => step.kind === 'search_web')
    expect(webSteps.map((step) => step.state)).toEqual(['ok', 'ok', 'ok', 'error'])
    expect(webSteps[3]?.result).toBeUndefined()
    expect(JSON.stringify(reply.steps)).not.toContain('Se alcanzó')
  })

  it('still advertises available and progress when the model list or default model fails', async () => {
    const { send, calls } = await setup({ failInquiryModels: true, model: null })

    const response = await send('GET', '/inquiries/availability')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      available: true,
      progress: true,
      alternatives: true,
      proposalText: true
    })
    expect(calls).toEqual([])
  })

  it('answers no_model instead of failing when a usable model disappears before the call', async () => {
    const models = [{ id: 'opencode-go/deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash' }]
    const { send } = await setup({
      models,
      inquiry: {
        source: {
          search: async () => ({ outcome: 'not_found' }),
          entry: async () => ({ outcome: 'not_found' })
        },
        calls: [],
        answer: 'No.',
        modelGone: true
      }
    })

    const response = await send('POST', '/inquiries', {
      ...start,
      model: 'opencode-go/deepseek-v4.1-flash',
      progressId: 'progress-gone-001'
    })

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({ code: 'no_model' })
  })

  it('publishes the two published request shapes unchanged beside the two extended named components', async () => {
    const { send } = await setup()
    const doc = (await (await send('GET', '/openapi.json')).json()) as {
      components: {
        schemas: Record<string, { anyOf?: unknown[]; properties?: Record<string, unknown> }>
      }
    }

    expect(doc.components.schemas.InquiryRequest?.anyOf).toEqual([
      publishedSnapshot,
      publishedFollowUp,
      { $ref: '#/components/schemas/InquirySnapshot' },
      { $ref: '#/components/schemas/InquiryFollowUp' }
    ])
    expect(doc.components.schemas.InquirySnapshot).toMatchObject({
      type: 'object',
      properties: {
        question: { type: 'string', minLength: 1, maxLength: 4000 },
        allowWeb: { type: 'boolean', enum: [true] },
        progressId: { type: 'string', pattern: '^[A-Za-z0-9-]{16,64}$' },
        model: { type: 'string', minLength: 1, maxLength: 200 }
      },
      required: ['question', 'card', 'surrounding'],
      additionalProperties: false
    })
    expect(doc.components.schemas.InquiryFollowUp).toMatchObject({
      type: 'object',
      properties: {
        question: { type: 'string', minLength: 1, maxLength: 4000 },
        threadId: { type: 'string', format: 'uuid' },
        allowWeb: { type: 'boolean', enum: [true] },
        progressId: { type: 'string', pattern: '^[A-Za-z0-9-]{16,64}$' },
        model: { type: 'string', minLength: 1, maxLength: 200 }
      },
      required: ['question', 'threadId'],
      additionalProperties: false
    })
  })

  it('rejects unknown fields with the same messages as before on both request shapes', async () => {
    const { send, calls } = await setup()

    const unknown = await send('POST', '/inquiries', { ...start, history: [] })
    expect(unknown.status).toBe(400)
    expect(await unknown.json()).toMatchObject({
      code: 'validation_failed',
      detail: '✖ Unrecognized key: "history"'
    })
    const unknownNext = await send('POST', '/inquiries', {
      threadId: DOC,
      question: 'Otra',
      history: []
    })
    expect(unknownNext.status).toBe(400)
    expect(await unknownNext.json()).toMatchObject({
      code: 'validation_failed',
      detail: '✖ Unrecognized key: "history"'
    })
    const badProgress = await send('POST', '/inquiries', { ...start, progressId: 'short' })
    expect(badProgress.status).toBe(400)
    expect(await badProgress.json()).toMatchObject({
      code: 'validation_failed',
      detail: '✖ Invalid string: must match pattern /^[A-Za-z0-9-]{16,64}$/\n  → at progressId'
    })
    expect(calls).toEqual([])
  })
})
