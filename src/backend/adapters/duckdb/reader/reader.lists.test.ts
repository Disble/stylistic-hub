import { describe, expect, it } from 'vitest'
import { fill } from './__tests__/fill'
import { modelSpan, saved, useReaderFile } from './__tests__/fixture'

/** Gives each test its file, recorder and reader. */
const setup = useReaderFile()

/** The first page of a list. */
const first = { limit: 50, offset: 0 }

describe('createDuckDbReader analyses', () => {
  it('lists the newest first and the ones with no steps last, each with its figures', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.analyses({}, {}, first)

    expect(total).toBe(3)
    expect(items).toEqual([
      {
        analysisId: 'a2',
        startedAt: '2026-12-11T09:00:00.000Z',
        documentKey: 'doc-2',
        parts: 1,
        requests: 2,
        tokens: 130,
        cost: expect.closeTo(0.3, 9),
        suggestions: 1,
        accepted: 0,
        rejected: 1,
        durationMs: 63000
      },
      {
        analysisId: 'a1',
        startedAt: '2026-12-10T10:00:00.000Z',
        documentKey: 'doc-1',
        parts: 2,
        requests: 2,
        tokens: 465,
        cost: 1.5,
        suggestions: 3,
        accepted: 1,
        rejected: 1,
        durationMs: 70000
      },
      {
        analysisId: 'a3',
        startedAt: null,
        documentKey: null,
        parts: 0,
        requests: 0,
        tokens: 0,
        cost: 0,
        suggestions: 1,
        accepted: 0,
        rejected: 0,
        durationMs: 0
      }
    ])
  })

  it('lists an analysis whose steps are weeks apart, as one resumed after the hub stayed closed', async () => {
    const { reader, recorder } = setup()
    const analysisId = 'a-long'
    await recorder.recordSpan(modelSpan('s1', { analysisId }))
    await recorder.recordSpan(
      modelSpan('s2', {
        analysisId,
        startedAt: '2027-01-20T10:00:00.000Z',
        endedAt: '2027-01-20T10:00:04.000Z'
      })
    )

    const { items } = await reader.analyses({}, {}, { limit: 50, offset: 0 })

    expect(items[0]?.durationMs).toBe(41 * 24 * 3600 * 1000 + 4000)
  })

  it('pages the list and still counts all of it', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.analyses({}, {}, { limit: 1, offset: 1 })

    expect([items.map((item) => item.analysisId), total]).toEqual([['a1'], 3])
  })

  it('keeps to the filters, counting only the steps and suggestions that match', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.analyses({ model: 'm-small' }, {}, first)

    expect(total).toBe(1)
    expect(items[0]).toMatchObject({ analysisId: 'a1', requests: 1, tokens: 300, suggestions: 1 })
  })
})

describe('createDuckDbReader requests', () => {
  it('lists the model requests newest first, with a preview and what each one suggested', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.requests({}, {}, first)

    expect(total).toBe(4)
    expect(items.map((item) => item.id)).toEqual(['s5', 's4', 's2', 's1'])
    expect(items.find((item) => item.id === 's1')).toEqual({
      id: 's1',
      analysisId: 'a1',
      startedAt: '2026-12-10T10:00:00.000Z',
      documentKey: 'doc-1',
      step: 'correction',
      model: 'm-big',
      promptVersion: 'p1',
      part: 0,
      preview: 'Ñandú come BAYAS. '.repeat(20).slice(0, 200),
      durationMs: 4000,
      tokens: 165,
      cost: 0.5,
      suggestions: 2,
      rejected: 1
    })
  })

  it('counts under a case only the request that owns the suggestion, not an earlier try of the same part', async () => {
    const { reader, recorder } = setup()
    const part = { analysisId: 'a1', chunkId: '0', part: 0 }
    await recorder.recordSpan(modelSpan('first-try', part))
    await recorder.recordSpan(
      modelSpan('second-try', {
        ...part,
        startedAt: '2026-12-10T10:01:00.000Z',
        endedAt: '2026-12-10T10:01:04.000Z'
      })
    )
    await recorder.recordSuggestions([saved('g1', { case: 'mejora' })])

    const { items } = await reader.requests({ case: 'mejora' }, {}, { limit: 50, offset: 0 })

    expect(items.map((item) => item.id)).toEqual(['second-try'])
    expect((await reader.totals({ case: 'mejora' })).requests).toBe(1)
  })

  it('sorts by duration, the slowest first, when asked', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items } = await reader.requests({}, { sort: 'duration' }, first)

    expect(items.map((item) => item.id)).toEqual(['s2', 's4', 's1', 's5'])
  })

  it.each([
    ['minDurationMs', { minDurationMs: 5000 }, ['s4', 's2']],
    ['minRejected', { minRejected: 1 }, ['s5', 's1']],
    ['search in what the model received, ignoring case', { search: 'bayas' }, ['s1']],
    ['search in what the model answered, ignoring case', { search: 'tilde' }, ['s2']],
    ['search for a character that is no wildcard', { search: '%' }, []]
  ])('filters by %s', async (_name, query, ids) => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.requests({}, query, first)

    expect([items.map((item) => item.id), total]).toEqual([ids, ids.length])
  })

  it('pages and keeps to the common filters', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.requests({ documentKey: 'doc-1' }, {}, { limit: 1, offset: 1 })

    expect([items.map((item) => item.id), total]).toEqual([['s1'], 2])
  })
})

describe('createDuckDbReader suggestions', () => {
  it('lists the newest first, the ones with no time last, each with its latest decision', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.suggestions({}, {}, first)

    expect(total).toBe(5)
    expect(items.map((item) => [item.id, item.decision])).toEqual([
      ['g4', 'reject'],
      ['g3', 'accept'],
      ['g1', 'reject'],
      ['g2', null],
      ['h1', null]
    ])
    expect(items[0]).toEqual({
      id: 'g4',
      analysisId: 'a2',
      suggestedAt: '2026-12-11T09:01:03.000Z',
      case: 'variante',
      origin: 'static',
      category: 'gramatica',
      severity: 'high',
      body: { anchor: 'voseo' },
      decision: 'reject',
      documentKey: 'doc-2',
      step: 'correction',
      part: 0
    })
    expect(items[4]).toMatchObject({
      step: null,
      part: 0,
      suggestedAt: null,
      case: null,
      origin: null,
      documentKey: null
    })
  })

  it.each([
    ['the last decision has no proposal', true],
    ['the last decision has a proposal', false]
  ])('takes the proposal from the latest decision when %s', async (_name, proposalFirst) => {
    const { reader, recorder } = setup()
    await recorder.recordSuggestions([
      saved('g1', { body: '{"anchor":"celeste","suggestedText":"celeste"}' })
    ])
    const older = {
      id: 'd1',
      suggestionId: 'g1',
      action: 'reject',
      hasComment: false,
      createdAt: '2026-12-18T10:00:00.000Z'
    }
    const newer = {
      id: 'd2',
      suggestionId: 'g1',
      action: 'accept',
      hasComment: false,
      createdAt: '2026-12-18T11:00:00.000Z'
    }
    const proposal = { text: 'turquesa', origin: 'alternative' as const }
    await recorder.recordDecision(proposalFirst ? { ...older, proposal } : older)
    await recorder.recordDecision(proposalFirst ? newer : { ...newer, proposal })

    const { items } = await reader.suggestions({}, {}, first)

    expect(items[0]).toMatchObject({
      decision: 'accept',
      body: { anchor: 'celeste', suggestedText: proposalFirst ? 'celeste' : 'turquesa' }
    })
  })

  it('finds a suggestion by its stored body fields and by its final proposal', async () => {
    const { reader, recorder } = setup()
    await recorder.recordSuggestions([
      saved('g1', {
        body: '{"anchor":"celeste","suggestedText":"celeste","context":"cielo","justification":"color"}'
      })
    ])
    await recorder.recordDecision({
      id: 'd1',
      suggestionId: 'g1',
      action: 'accept',
      hasComment: false,
      createdAt: '2026-12-18T10:00:00.000Z',
      proposal: { text: 'turquesa', origin: 'alternative' }
    })

    const idsFor = async (search: string) =>
      (await reader.suggestions({}, { search }, first)).items.map((item) => item.id)

    expect(await idsFor('celeste')).toEqual(['g1'])
    expect(await idsFor('cielo')).toEqual(['g1'])
    expect(await idsFor('color')).toEqual(['g1'])
    expect(await idsFor('turquesa')).toEqual(['g1'])
  })

  it('includes the final proposal in the list and the detail when the stored body has no suggestedText', async () => {
    const { reader, recorder } = setup()
    await recorder.recordSuggestions([saved('g1', { body: '{"anchor":"celeste","justification":"color"}' })])
    await recorder.recordDecision({
      id: 'd1',
      suggestionId: 'g1',
      action: 'accept',
      hasComment: false,
      createdAt: '2026-12-18T10:00:00.000Z',
      proposal: { text: 'turquesa', origin: 'author' }
    })

    const { items } = await reader.suggestions({}, {}, first)
    const detail = await reader.analysis('a1')

    expect(items[0]?.body).toEqual({
      anchor: 'celeste',
      justification: 'color',
      suggestedText: 'turquesa'
    })
    expect(detail?.suggestions[0]?.body).toEqual({
      anchor: 'celeste',
      justification: 'color',
      suggestedText: 'turquesa'
    })
  })

  it.each([
    ['decision accept', { decision: 'accept' as const }, ['g3']],
    ['decision reject', { decision: 'reject' as const }, ['g4', 'g1']],
    ['decision none', { decision: 'none' as const }, ['g2', 'h1']],
    ['search in the body, ignoring case', { search: 'VOSEO' }, ['g4', 'g1']]
  ])('filters by %s', async (_name, query, ids) => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items } = await reader.suggestions({}, query, first)

    expect(items.map((item) => item.id)).toEqual(ids)
  })

  it('keeps to the common filters and pages', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const byCase = await reader.suggestions({ case: 'error' }, {}, first)
    const paged = await reader.suggestions({}, {}, { limit: 2, offset: 4 })

    expect(byCase.items.map((item) => item.id)).toEqual(['g3', 'g1'])
    expect([paged.items.map((item) => item.id), paged.total]).toEqual([['h1'], 5])
  })
})

describe('createDuckDbReader analyses, searched', () => {
  it.each([
    ['what a step received, ignoring case', 'BAYAS', ['a1']],
    ['what a step answered', 'tilde', ['a1']],
    ['text in another analysis', 'third', ['a2']],
    ['a character that is no wildcard', '%', []]
  ])('finds the analyses by %s', async (_name, search, ids) => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items, total } = await reader.analyses({}, { search }, first)

    expect([items.map((item) => item.analysisId), total]).toEqual([ids, ids.length])
  })
})

describe('createDuckDbReader requests, summed', () => {
  it.each([
    ['no filter', {}, {}],
    ['a model', { model: 'm-small' }, {}],
    ['a rejected threshold', {}, { minRejected: 1 }],
    ['a duration threshold and a search', {}, { minDurationMs: 3000, search: 'BAYAS' }],
    ['a search nothing matches', {}, { search: 'zzz' }]
  ])(
    'sums the cost, tokens, suggestions and rejected of every match, under %s',
    async (_name, filter, query) => {
      const { reader, recorder } = setup()
      await fill(recorder)

      const all = await reader.requests(filter, query, { limit: 200, offset: 0 })
      const paged = await reader.requests(filter, query, { limit: 1, offset: 0 })

      const sum = (key: 'cost' | 'tokens' | 'suggestions' | 'rejected') =>
        all.items.reduce((total, item) => total + item[key], 0)
      const expected = {
        cost: sum('cost'),
        tokens: sum('tokens'),
        suggestions: sum('suggestions'),
        rejected: sum('rejected')
      }
      // Sums of doubles: the record adds them in its own order.
      expect(all.cost).toBeCloseTo(expected.cost, 9)
      expect({ tokens: all.tokens, suggestions: all.suggestions, rejected: all.rejected }).toEqual({
        tokens: expected.tokens,
        suggestions: expected.suggestions,
        rejected: expected.rejected
      })
      expect({
        cost: paged.cost,
        tokens: paged.tokens,
        suggestions: paged.suggestions,
        rejected: paged.rejected
      }).toEqual(expected)
      expect(paged.items.length).toBe(Math.min(1, all.total))
    }
  )

  it('sums something, not zeros, for the unfiltered record', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { cost, tokens, suggestions } = await reader.requests({}, {}, first)

    expect(cost).toBeGreaterThan(0)
    expect(tokens).toBeGreaterThan(0)
    expect(suggestions).toBeGreaterThan(0)
  })
})

describe('createDuckDbReader suggestions, where they come from', () => {
  it('counts the model requests and the analyses all the matching suggestions come from, not only the page', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const all = await reader.suggestions({}, {}, { limit: 1, offset: 0 })
    const errors = await reader.suggestions({ case: 'error' }, {}, first)

    expect([all.items.length, all.total, all.requests, all.analyses]).toEqual([1, 5, 3, 3])
    expect([errors.total, errors.requests, errors.analyses]).toEqual([2, 2, 1])
  })

  it('leaves the request id out of the items', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const { items } = await reader.suggestions({}, {}, first)

    expect(items[0]).not.toHaveProperty('spanId')
  })
})

describe('createDuckDbReader analysis', () => {
  it('gives the steps in time order with every column, and the suggestions with their step and decision', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const detail = await reader.analysis('a1')

    expect(detail?.documentKey).toBe('doc-1')
    expect(detail?.spans.map((span) => span.id)).toEqual(['s1', 's3', 's2'])
    expect(detail?.spans[0]).toEqual({
      id: 's1',
      analysisId: 'a1',
      chunkId: '0',
      part: 0,
      documentKey: 'doc-1',
      step: 'correction',
      kind: 'model',
      startedAt: '2026-12-10T10:00:00.000Z',
      endedAt: '2026-12-10T10:00:04.000Z',
      firstTokenAt: null,
      provider: null,
      model: 'm-big',
      fastTier: null,
      promptVersion: 'p1',
      responseId: null,
      stopReason: null,
      error: null,
      inputTokens: 100,
      outputTokens: 50,
      cacheReadTokens: 10,
      cacheWriteTokens: 5,
      reasoningTokens: 7,
      cost: 0.5,
      inputCost: 0.2,
      outputCost: 0.25,
      cacheReadCost: 0.03,
      cacheWriteCost: 0.02,
      system: 'system one',
      input: 'Ñandú come BAYAS. '.repeat(20),
      output: '{"suggestions":[]}',
      images: null
    })
    expect(detail?.suggestions).toEqual([
      {
        id: 'g1',
        spanId: 's1',
        chunkId: '0',
        part: 0,
        position: 0,
        category: 'gramatica',
        severity: 'high',
        case: 'error',
        origin: 'model',
        body: { anchor: 'voseo' },
        decision: 'reject'
      },
      expect.objectContaining({ id: 'g2', spanId: 's1', decision: null }),
      expect.objectContaining({ id: 'g3', spanId: 's2', part: 1, decision: 'accept' })
    ])
  })

  it('gives an analysis kept from before the record with its suggestions and no steps', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const detail = await reader.analysis('a3')

    expect(detail).toMatchObject({ analysisId: 'a3', documentKey: null, spans: [] })
    expect(detail?.suggestions).toEqual([expect.objectContaining({ id: 'h1', spanId: null, case: null })])
  })

  it('gives nothing for an analysis the record has never seen', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    expect(await reader.analysis('nope')).toBeUndefined()
  })
})
