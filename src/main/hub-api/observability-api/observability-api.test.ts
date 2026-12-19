import { afterEach, describe, expect, it } from 'vitest'
import type {
  ObservabilityAnalysisDetail,
  ObservabilityAnalysisItem,
  ObservabilityRequestItem,
  ObservabilitySuggestionItem,
  ObservabilityTotals
} from '../../../shared/bridge'
import {
  startFixtureServer,
  type Answer,
  type FixtureServer,
  type SeenRequest
} from '../__tests__/hub-server'
import { createObservabilityApi } from './observability-api'

/** Servers of the current test, all closed afterwards. */
let open: FixtureServer[] = []

afterEach(async () => {
  await Promise.all(open.map((server) => server.close()))
  open = []
})

/** Starts a fixture server and the observability API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createObservabilityApi(server.connection), seen: server.seen }
}

/** The answer of a route, as the server gives it. */
const ok = (body: unknown) => () => ({ status: 200, body })

/** The message of an answer the hub cannot read. */
const NOT_UNDERSTOOD = 'The hub server answered something this hub does not understand.'

/** The totals of a period, invented. */
const TOTALS: ObservabilityTotals = {
  requests: 3,
  inputTokens: 1200,
  outputTokens: 300,
  cacheReadTokens: 50,
  cacheWriteTokens: 10,
  reasoningTokens: 0,
  cost: 0.42,
  suggestions: 5,
  accepted: 2,
  rejected: 1,
  analyses: 2
}

/** One analysis of a list, invented. */
const ANALYSIS: ObservabilityAnalysisItem = {
  analysisId: 'a1',
  startedAt: '2026-12-01T10:00:00.000Z',
  status: 'completed',
  documentKey: 'doc-1',
  documentTitle: 'A short story',
  parts: 2,
  requests: 3,
  tokens: 1560,
  cost: 0.42,
  suggestions: 5,
  durationMs: 4200,
  accepted: 3,
  rejected: 1
}

/** One request of a list, invented. */
const REQUEST: ObservabilityRequestItem = {
  id: 's1',
  analysisId: 'a1',
  startedAt: '2026-12-01T10:00:01.000Z',
  documentKey: 'doc-1',
  documentTitle: null,
  step: 'correction',
  part: 0,
  model: 'openai/gpt-5.4',
  promptVersion: 'v3',
  preview: 'The text the model received.',
  durationMs: 900,
  tokens: 520,
  cost: 0.14,
  suggestions: 2,
  rejected: 1
}

/** One suggestion of a list, invented. */
const SUGGESTION: ObservabilitySuggestionItem = {
  id: 'g1',
  analysisId: 'a1',
  suggestedAt: '2026-12-01T10:00:02.000Z',
  case: 'mejora',
  origin: 'model',
  category: 'style',
  severity: 'low',
  step: 'correction',
  part: 0,
  body: { original: 'one', replacement: 'two' },
  decision: null,
  documentKey: 'doc-1',
  documentTitle: 'A short story'
}

/** One analysis in detail, invented. */
const DETAIL: ObservabilityAnalysisDetail = {
  analysisId: 'a1',
  status: 'completed',
  documentKey: 'doc-1',
  documentTitle: 'A short story',
  spans: [
    {
      id: 's1',
      kind: 'model',
      startedAt: '2026-12-01T10:00:01.000Z',
      endedAt: '2026-12-01T10:00:02.000Z',
      fastTier: null,
      analysisId: 'a1',
      chunkId: 'c1',
      documentKey: 'doc-1',
      step: 'correction',
      firstTokenAt: null,
      provider: 'openai',
      model: 'openai/gpt-5.4',
      promptVersion: 'v3',
      responseId: null,
      stopReason: 'stop',
      error: null,
      system: 'You correct text.',
      input: 'The text.',
      output: '[]',
      part: 1,
      inputTokens: 100,
      outputTokens: 20,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      reasoningTokens: null,
      cost: 0.01,
      inputCost: 0.004,
      outputCost: 0.006,
      cacheReadCost: null,
      cacheWriteCost: null
    }
  ],
  suggestions: [
    {
      id: 'g1',
      spanId: 's1',
      chunkId: 'c1',
      part: 1,
      position: 0,
      category: 'style',
      severity: 'low',
      case: 'mejora',
      origin: 'model',
      body: { original: 'one' },
      decision: 'accept'
    }
  ]
}

describe('observability api', () => {
  it('reads the totals with the hub token and the filters it is given', async () => {
    const { api, seen } = await setup(ok(TOTALS))

    await expect(
      api.totals({
        from: '2026-12-01T00:00:00Z',
        to: '2026-12-08T00:00:00Z',
        model: 'openai/gpt-5.4',
        case: 'error'
      })
    ).resolves.toEqual(TOTALS)

    expect(seen.map((r) => [r.method, r.url])).toEqual([
      [
        'GET',
        '/api/v1/observability/totals?from=2026-12-01T00%3A00%3A00Z&to=2026-12-08T00%3A00%3A00Z&model=openai%2Fgpt-5.4&case=error'
      ]
    ])
    expect(seen[0]?.authorization).toMatch(/^Bearer /)
  })

  it('leaves a filter that is not given out of the query, and sends no query when none is given', async () => {
    const { api, seen } = await setup(ok(TOTALS))

    await api.totals({})
    await api.totals({ step: 'correction', model: undefined, documentKey: undefined })

    expect(seen.map((r) => r.url)).toEqual([
      '/api/v1/observability/totals',
      '/api/v1/observability/totals?step=correction'
    ])
  })

  it('rejects a totals answer that is not totals', async () => {
    const { api } = await setup(ok({ requests: 'many' }))

    await expect(api.totals({})).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('reads the breakdown rows by one dimension, with the period before or null', async () => {
    const figures = { requests: 1, tokens: 10, cost: 0.1, suggestions: 2, accepted: 1, rejected: 1 }
    const rows = [
      {
        key: 'a41c9e2',
        title: null,
        step: 'correction',
        firstSeen: '2026-12-01T10:00:00.000Z',
        lastSeen: '2026-12-02T10:00:00.000Z',
        ...figures,
        previous: figures
      },
      { key: null, title: 'La casa', step: null, firstSeen: null, lastSeen: null, ...figures, previous: null }
    ]
    const { api, seen } = await setup(ok({ rows }))

    await expect(api.breakdown({ by: 'promptVersion', promptVersion: 'v3' })).resolves.toEqual(rows)

    expect(seen[0]?.url).toBe('/api/v1/observability/breakdown?by=promptVersion&promptVersion=v3')
  })

  it('rejects a breakdown row without its figures', async () => {
    const { api } = await setup(ok({ rows: [{ key: 'x' }] }))

    await expect(api.breakdown({ by: 'step' })).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('reads the series rows', async () => {
    const rows = [
      {
        day: '2026-12-01',
        inputTokens: 10,
        cacheReadTokens: 2,
        outputTokens: 3,
        cost: 0.01,
        inputCost: 0.004,
        cacheReadCost: 0.001,
        outputCost: 0.005
      }
    ]
    const { api, seen } = await setup(ok({ rows }))

    await expect(api.series({ documentKey: 'doc-1' })).resolves.toEqual(rows)

    expect(seen[0]?.url).toBe('/api/v1/observability/series?documentKey=doc-1')
  })

  it('reads the author figures, with the filter it asks for', async () => {
    const headline = { acceptedShare: 0.5, suggestionsPerThousandWords: 12 }
    const figures = {
      weeks: [{ week: '2026-12-07', accepted: 1, rejected: 1, notReviewed: 0 }],
      analyses: [{ analysisId: 'a1', startedAt: '2026-12-10T10:00:00.000Z', words: 100, suggestions: 2 }],
      categories: [{ category: 'estilo', suggestions: 2, accepted: 1, rejected: 1, notReviewed: 0 }],
      headline,
      previous: null
    }
    const { api, seen } = await setup(ok(figures))

    await expect(api.author({ documentKey: 'doc-1' })).resolves.toEqual(figures)

    expect(seen[0]?.url).toBe('/api/v1/observability/author?documentKey=doc-1')
  })

  it('rejects an author answer that is not what the charts draw', async () => {
    const { api } = await setup(ok({ weeks: [] }))

    await expect(api.author({})).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('rejects a series answer without rows', async () => {
    const { api } = await setup(ok({}))

    await expect(api.series({})).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('reads a page of analyses, with the page it asks for', async () => {
    const page = {
      items: [ANALYSIS, { ...ANALYSIS, startedAt: null, status: null, documentTitle: null }],
      total: 9
    }
    const { api, seen } = await setup(ok(page))

    await expect(api.analyses({ limit: 2, offset: 4, step: 'correction', search: 'a b' })).resolves.toEqual(
      page
    )

    expect(seen[0]?.url).toBe('/api/v1/observability/analyses?limit=2&offset=4&step=correction&search=a+b')
  })

  it('rejects an analyses answer whose item is malformed', async () => {
    const { api } = await setup(ok({ items: [{ analysisId: 7 }], total: 1 }))

    await expect(api.analyses({})).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('reads a page of requests with its extra parameters, a zero among them', async () => {
    const page = { items: [REQUEST], total: 1, cost: 0.14, tokens: 520, suggestions: 2, rejected: 1 }
    const { api, seen } = await setup(ok(page))

    await expect(
      api.requests({ minDurationMs: 500, minRejected: 0, search: 'text received', sort: 'duration' })
    ).resolves.toEqual(page)

    expect(seen[0]?.url).toBe(
      '/api/v1/observability/requests?minDurationMs=500&minRejected=0&search=text+received&sort=duration'
    )
  })

  it('rejects a requests answer whose item is malformed', async () => {
    const { api } = await setup(ok({ items: [{ id: 's1' }], total: 1 }))

    await expect(api.requests({})).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('reads a page of suggestions with its decision filter', async () => {
    const page = { items: [SUGGESTION], total: 1, requests: 3, analyses: 2 }
    const { api, seen } = await setup(ok(page))

    await expect(api.suggestions({ decision: 'none', search: 'one' })).resolves.toEqual(page)

    expect(seen[0]?.url).toBe('/api/v1/observability/suggestions?decision=none&search=one')
  })

  it('rejects a suggestions answer whose body is not an object', async () => {
    const { api } = await setup(
      ok({ items: [{ ...SUGGESTION, body: 'text' }], total: 1, requests: 1, analyses: 1 })
    )

    await expect(api.suggestions({})).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('reads one analysis with its steps and suggestions, escaping the id in the path', async () => {
    const { api, seen } = await setup(ok(DETAIL))

    await expect(api.analysis('a/1 b')).resolves.toEqual(DETAIL)

    expect(seen[0]?.url).toBe('/api/v1/observability/analyses/a%2F1%20b')
  })

  it('rejects an analysis whose step is malformed', async () => {
    const { api } = await setup(ok({ ...DETAIL, spans: [{ id: 's1' }] }))

    await expect(api.analysis('a1')).rejects.toThrow(NOT_UNDERSTOOD)
  })

  it('rejects an unknown analysis with the API detail', async () => {
    const { api } = await setup(() => ({ status: 404, body: { status: 404, detail: 'No such analysis.' } }))

    await expect(api.analysis('gone')).rejects.toThrow('No such analysis.')
  })

  it('rejects an invalid query with the API detail', async () => {
    const { api } = await setup(() => ({
      status: 400,
      body: { status: 400, code: 'validation_failed', detail: 'The query is not valid.' }
    }))

    await expect(api.totals({ from: 'yesterday' })).rejects.toThrow('The query is not valid.')
  })

  it('rejects when the server answers something that is not JSON', async () => {
    const { api } = await setup(() => ({ status: 200, body: 'not json' }))

    await expect(api.series({})).rejects.toThrow(NOT_UNDERSTOOD)
  })
})
