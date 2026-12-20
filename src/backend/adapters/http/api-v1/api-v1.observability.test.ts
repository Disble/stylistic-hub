import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DOC, useApiV1 } from './__tests__/harness'

/** An analysis the hub database knows, over a titled document. */
const A1 = '9b34d854-0136-4120-bfe3-300a8ecbcc0e'
/** An analysis the hub database knows, over a document it holds no title for. */
const A2 = '0f5c1c2e-7a1d-4a55-8d0f-6f1b2f8e9a10'
/** An analysis only the record knows. */
const A3 = '5d0b5e1a-2f0e-4c34-9d8a-3b7a6c1e4f22'

/** What the reads answer, as far as the dimension test reads it. */
interface Answer {
  rows: { key: string | null; suggestions: number }[]
  requests: number
  suggestions: number
  total: number
}

describe('API v1 observability', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  /** The API over a hub that knows two analyses, and a record with their requests and suggestions. */
  async function filled() {
    const hub = await setup()
    hub.documents.resolve({ documentKey: DOC, title: 'La casa del río' })
    hub.documents.resolve({ documentKey: 'other-doc' })
    hub.analyses.create({ id: A1, documentId: DOC, chunks: [{ id: '0', parts: 1 }] })
    hub.analyses.create({ id: A2, documentId: 'other-doc', chunks: [{ id: '0', parts: 1 }] })
    const { recorder } = hub
    await recorder.recordSpan({
      id: 's1',
      kind: 'model',
      step: 'correction',
      analysisId: A1,
      chunkId: '0',
      part: 0,
      documentKey: DOC,
      model: 'm-big',
      promptVersion: 'p1',
      startedAt: '2026-12-10T10:00:00.000Z',
      endedAt: '2026-12-10T10:00:04.000Z',
      inputTokens: 100,
      outputTokens: 50,
      cost: 0.5,
      inputCost: 0.2,
      outputCost: 0.3,
      input: 'Ñandú come bayas',
      output: 'listo'
    })
    await recorder.recordSpan({
      id: 's2',
      kind: 'model',
      step: 'correction',
      analysisId: A2,
      chunkId: '0',
      part: 0,
      documentKey: 'other-doc',
      model: 'm-small',
      promptVersion: 'p2',
      startedAt: '2026-12-11T09:00:00.000Z',
      endedAt: '2026-12-11T09:00:09.000Z',
      inputTokens: 40,
      outputTokens: 10,
      cost: 0.1,
      inputCost: 0.04,
      outputCost: 0.06,
      input: 'otra cosa',
      output: 'x'
    })
    const base = {
      chunkId: '0',
      part: 0,
      position: 0,
      category: 'gramatica',
      severity: 'high',
      origin: 'model' as const
    }
    await recorder.recordSuggestions([
      { ...base, id: 'g1', analysisId: A1, case: 'error', body: '{"anchor":"bayas"}' },
      { ...base, id: 'g2', analysisId: A2, case: 'mejora', body: '{"anchor":"cosa"}' },
      { ...base, id: 'g3', analysisId: A3, case: null, origin: null, body: '{"anchor":"vieja"}' }
    ])
    await recorder.recordDecision({
      id: 'd1',
      suggestionId: 'g1',
      action: 'reject',
      hasComment: false,
      createdAt: '2026-12-10T11:00:00.000Z'
    })
    return hub
  }

  it('answers the totals of a period', async () => {
    const { send } = await filled()

    const response = await send(
      'GET',
      '/observability/totals?from=2026-12-10T00:00:00Z&to=2026-12-11T00:00:00Z'
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      requests: 1,
      inputTokens: 100,
      outputTokens: 50,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      reasoningTokens: 0,
      cost: 0.5,
      suggestions: 1,
      accepted: 0,
      rejected: 1,
      analyses: 1
    })
  })

  it('answers the breakdown by one dimension, with the period before', async () => {
    const { send } = await filled()

    const response = await send(
      'GET',
      '/observability/breakdown?by=model&from=2026-12-11T00:00:00Z&to=2026-12-12T00:00:00Z'
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      rows: [
        {
          key: 'm-small',
          requests: 1,
          tokens: 50,
          cost: 0.1,
          suggestions: 1,
          accepted: 0,
          rejected: 0,
          firstSeen: '2026-12-11T09:00:00.000Z',
          lastSeen: '2026-12-11T09:00:00.000Z',
          step: null,
          title: null,
          previous: { requests: 0, tokens: 0, cost: 0, suggestions: 0, accepted: 0, rejected: 0 }
        }
      ]
    })
  })

  it('answers the author figures: weeks, analyses, categories and the headline with the period before', async () => {
    const { send } = await filled()

    const response = await send(
      'GET',
      '/observability/author?from=2026-12-10T00:00:00Z&to=2026-12-12T00:00:00Z'
    )

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      weeks: [{ week: '2026-12-07', accepted: 0, rejected: 1, notReviewed: 1 }],
      analyses: [],
      categories: [{ category: 'gramatica', suggestions: 2, accepted: 0, rejected: 1, notReviewed: 1 }],
      headline: { acceptedShare: 0, suggestionsPerThousandWords: null },
      previous: { acceptedShare: null, suggestionsPerThousandWords: null }
    })
  })

  it('names the step of each prompt version in a breakdown by prompt version', async () => {
    const { send } = await filled()

    const { rows } = (await (await send('GET', '/observability/breakdown?by=promptVersion')).json()) as {
      rows: { key: string | null; step: string | null }[]
    }

    expect(Object.fromEntries(rows.map((row) => [row.key, row.step]))).toEqual({
      p1: 'correction',
      p2: 'correction',
      null: null
    })
  })

  it('gives the title of each document in a breakdown by document', async () => {
    const { send } = await filled()

    const { rows } = (await (await send('GET', '/observability/breakdown?by=document')).json()) as {
      rows: { key: string | null; title: string | null }[]
    }

    expect(Object.fromEntries(rows.map((row) => [row.key, row.title]))).toEqual({
      [DOC]: 'La casa del río',
      'other-doc': null,
      null: null
    })
  })

  it('answers the series per day', async () => {
    const { send } = await filled()

    const response = await send('GET', '/observability/series?model=m-big')

    expect(await response.json()).toEqual({
      rows: [
        {
          day: '2026-12-10',
          inputTokens: 100,
          cacheReadTokens: 0,
          outputTokens: 50,
          cost: 0.5,
          inputCost: 0.2,
          cacheReadCost: 0,
          outputCost: 0.3
        }
      ]
    })
  })

  it('lists the analyses with the status and document title the hub database holds', async () => {
    const { send } = await filled()

    const response = await send('GET', '/observability/analyses')

    expect(response.status).toBe(200)
    const { items, total } = (await response.json()) as { items: Record<string, unknown>[]; total: number }
    expect(total).toBe(3)
    expect(items.map((item) => [item['analysisId'], item['status'], item['documentTitle']])).toEqual([
      [A2, 'running', null],
      [A1, 'running', 'La casa del río'],
      [A3, null, null]
    ])
    expect(items[2]).toMatchObject({ startedAt: null, requests: 0, suggestions: 1 })
  })

  it('keeps the newest analysis of each document with analysis=latest, over every list and total', async () => {
    const { send, recorder } = await filled()
    await recorder.recordSpan({
      id: 's-old',
      kind: 'model',
      step: 'correction',
      analysisId: '11111111-2222-4333-8444-555555555555',
      chunkId: '0',
      part: 0,
      documentKey: DOC,
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:00:04.000Z'
    })

    const every = (await (await send('GET', '/observability/analyses')).json()) as { total: number }
    const newest = (await (await send('GET', '/observability/analyses?analysis=latest')).json()) as {
      items: { analysisId: string; accepted: number; rejected: number }[]
    }
    const requests = (await (await send('GET', '/observability/requests?analysis=latest')).json()) as {
      items: { id: string }[]
    }
    const totals = (await (await send('GET', '/observability/totals?analysis=latest')).json()) as {
      analyses: number
      requests: number
    }
    const invalid = await send('GET', '/observability/analyses?analysis=oldest')

    expect(every.total).toBe(4)
    expect(newest.items.map((item) => item.analysisId)).toEqual([A2, A1])
    expect(newest.items.map((item) => [item.accepted, item.rejected])).toEqual([
      [0, 0],
      [0, 1]
    ])
    expect(requests.items.map((item) => item.id)).toEqual(['s2', 's1'])
    expect([totals.analyses, totals.requests]).toEqual([2, 2])
    expect(invalid.status).toBe(400)
  })

  it('finds analyses by the text of their steps, ignoring case and taking % for no wildcard', async () => {
    const { send } = await filled()

    const found = (await (await send('GET', '/observability/analyses?search=BAYAS')).json()) as {
      items: { analysisId: string }[]
      total: number
    }
    const none = await (await send('GET', '/observability/analyses?search=%25')).json()

    expect([found.items.map((item) => item.analysisId), found.total]).toEqual([[A1], 1])
    expect(none).toEqual({ items: [], total: 0 })
  })

  it('says where the matching suggestions come from, and the step and part of each', async () => {
    const { send } = await filled()

    const answer = (await (await send('GET', '/observability/suggestions?limit=1')).json()) as Record<
      string,
      unknown
    >
    const all = (await (await send('GET', '/observability/suggestions')).json()) as {
      items: { id: string; step: string | null; part: number }[]
    }

    expect([answer['total'], answer['requests'], answer['analyses']]).toEqual([3, 2, 3])
    expect(all.items.map((item) => [item.id, item.step, item.part])).toEqual([
      ['g2', 'correction', 0],
      ['g1', 'correction', 0],
      ['g3', null, 0]
    ])
  })

  it('lists the model requests, filtered, searched, sorted and paged, with the document title', async () => {
    const { send } = await filled()

    const all = (await (await send('GET', '/observability/requests')).json()) as {
      items: { id: string; documentTitle: string | null; preview: string; part: number | null }[]
      total: number
    }
    const searched = await (await send('GET', '/observability/requests?search=BAYAS')).json()
    const slowest = await (await send('GET', '/observability/requests?sort=duration&limit=1')).json()
    const rejected = await (await send('GET', '/observability/requests?minRejected=1')).json()
    const slow = await (await send('GET', '/observability/requests?minDurationMs=5000')).json()

    expect(all.items.map((item) => [item.id, item.documentTitle])).toEqual([
      ['s2', null],
      ['s1', 'La casa del río']
    ])
    expect(all.items.map((item) => item.part)).toEqual([0, 0])
    expect(all).toMatchObject({ cost: 0.6, tokens: 200, suggestions: 2, rejected: 1 })
    expect(all.items[1]?.preview).toBe('Ñandú come bayas')
    expect((searched as { items: { id: string }[] }).items.map((item) => item.id)).toEqual(['s1'])
    expect(slowest).toMatchObject({ items: [{ id: 's2' }], total: 2 })
    expect((rejected as { items: { id: string }[] }).items.map((item) => item.id)).toEqual(['s1'])
    expect((slow as { items: { id: string }[] }).items.map((item) => item.id)).toEqual(['s2'])
  })

  it('lists the suggestions, filtered by decision and case, with the body as an object', async () => {
    const { send } = await filled()

    const none = await (await send('GET', '/observability/suggestions?decision=none')).json()
    const rejected = await (await send('GET', '/observability/suggestions?decision=reject&case=error')).json()
    const found = await (await send('GET', '/observability/suggestions?search=COSA')).json()

    expect((none as { items: { id: string }[] }).items.map((item) => item.id)).toEqual(['g2', 'g3'])
    expect(rejected).toMatchObject({
      total: 1,
      items: [
        {
          id: 'g1',
          case: 'error',
          decision: 'reject',
          body: { anchor: 'bayas' },
          documentTitle: 'La casa del río'
        }
      ]
    })
    expect((found as { items: { id: string }[] }).items.map((item) => item.id)).toEqual(['g2'])
  })

  it('answers one analysis with its steps and suggestions', async () => {
    const { send } = await filled()

    const response = await send('GET', `/observability/analyses/${A1}`)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      analysisId: A1,
      status: 'running',
      documentKey: DOC,
      documentTitle: 'La casa del río',
      spans: [
        {
          id: 's1',
          kind: 'model',
          input: 'Ñandú come bayas',
          output: 'listo',
          inputTokens: 100,
          inputCost: 0.2
        }
      ],
      suggestions: [{ id: 'g1', spanId: 's1', case: 'error', decision: 'reject' }]
    })
  })

  it('answers 404 for an analysis neither the record nor the hub database knows', async () => {
    const { send } = await filled()

    const response = await send(
      'GET',
      `/observability/analyses/${'1'.repeat(8)}-1111-4111-8111-${'1'.repeat(12)}`
    )

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ code: 'not_found' })
  })

  it('groups by category and severity, and filters every route by them, as it does by case', async () => {
    const { send } = await filled()
    const get = async (path: string) => (await (await send('GET', path)).json()) as Answer

    const byCategory = await get('/observability/breakdown?by=category')
    const bySeverity = await get('/observability/breakdown?by=severity')
    const byCase = await get('/observability/breakdown?by=case')
    const kept = await get('/observability/totals?category=gramatica&severity=high')
    const none = await get('/observability/totals?category=estilo')
    const list = await get('/observability/suggestions?category=gramatica&severity=high')
    const noneListed = await get('/observability/requests?severity=low')

    expect(byCategory['rows'].map((row) => [row.key, row.suggestions])).toEqual([['gramatica', 3]])
    expect(bySeverity['rows'].map((row) => row.key)).toEqual(['high'])
    expect(byCase['rows'].map((row) => String(row.key)).sort()).toEqual(['error', 'mejora', 'null'])
    expect([kept['requests'], kept['suggestions']]).toEqual([2, 3])
    expect([none['requests'], none['suggestions']]).toEqual([0, 0])
    expect(list['total']).toBe(3)
    expect(noneListed).toMatchObject({ items: [], total: 0 })
  })

  it.each([
    ['an instant that is no date', '/observability/totals?from=yesterday'],
    ['a case that does not exist', '/observability/totals?case=duda'],
    ['an empty category', '/observability/totals?category='],
    ['a severity that is not text', '/observability/series?severity=' + 'x'.repeat(65)],
    ['a dimension that does not exist', '/observability/breakdown?by=color'],
    ['no dimension for the breakdown', '/observability/breakdown'],
    ['a limit over 200', '/observability/requests?limit=201'],
    ['a duration past what the record can hold', '/observability/requests?minDurationMs=2147483648'],
    ['a count past what the record can hold', '/observability/requests?minRejected=2147483648'],
    ['an empty search of the analyses', '/observability/analyses?search='],
    ['a limit under 1', '/observability/analyses?limit=0'],
    ['a negative offset', '/observability/suggestions?offset=-1'],
    ['a sort that does not exist', '/observability/requests?sort=cost'],
    ['a decision that does not exist', '/observability/suggestions?decision=maybe'],
    ['an analysis id that is no UUID', '/observability/analyses/not-a-uuid']
  ])('answers 400 validation_failed for %s', async (_name, path) => {
    const { send } = await filled()

    const response = await send('GET', path)

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'validation_failed' })
  })

  it('answers empty results and creates no file when nothing has been recorded', async () => {
    const { send, observabilityPath } = await setup()

    const totals = await (await send('GET', '/observability/totals')).json()
    const analyses = await (await send('GET', '/observability/analyses')).json()

    expect(totals).toMatchObject({ requests: 0, cost: 0, suggestions: 0 })
    expect(analyses).toEqual({ items: [], total: 0 })
    expect(existsSync(observabilityPath)).toBe(false)
  })

  it('publishes the cost per kind, the rejected count, the first sight and the title in the OpenAPI document', async () => {
    const { send } = await setup()

    const { components } = (await (await send('GET', '/openapi.json')).json()) as {
      components: {
        schemas: Record<string, { properties: { rows: { items: { properties: Record<string, unknown> } } } }>
      }
    }

    const series = components.schemas['ObservabilitySeries']?.properties.rows.items.properties
    const breakdown = components.schemas['ObservabilityBreakdown']?.properties.rows.items.properties
    expect(Object.keys(series ?? {})).toEqual(
      expect.arrayContaining(['inputCost', 'cacheReadCost', 'outputCost'])
    )
    expect(Object.keys(breakdown ?? {})).toEqual(
      expect.arrayContaining(['rejected', 'firstSeen', 'lastSeen', 'step', 'title', 'previous'])
    )
  })

  it('publishes the list fields of the Explore screen in the OpenAPI document', async () => {
    const { send } = await setup()

    const { components, paths } = (await (await send('GET', '/openapi.json')).json()) as {
      components: {
        schemas: Record<string, { properties: Record<string, { items?: { properties: object } }> }>
      }
      paths: Record<string, { get: { parameters: { name: string }[] } }>
    }

    const suggestions = components.schemas['ObservabilitySuggestions']?.properties
    const requests = components.schemas['ObservabilityRequests']?.properties
    expect(Object.keys(suggestions ?? {})).toEqual(expect.arrayContaining(['requests', 'analyses']))
    expect(Object.keys(suggestions?.['items']?.items?.properties ?? {})).toEqual(
      expect.arrayContaining(['step', 'part'])
    )
    expect(Object.keys(requests ?? {})).toEqual(
      expect.arrayContaining(['cost', 'tokens', 'suggestions', 'rejected'])
    )
    expect(Object.keys(requests?.['items']?.items?.properties ?? {})).toContain('part')
    expect(paths['/observability/analyses']?.get.parameters.map((parameter) => parameter.name)).toContain(
      'search'
    )
  })

  it('publishes the routes and their schemas in the OpenAPI document', async () => {
    const { send } = await setup()

    const document = (await (await send('GET', '/openapi.json')).json()) as { paths: Record<string, unknown> }

    expect(
      Object.keys(document.paths)
        .filter((path) => path.startsWith('/observability'))
        .sort()
    ).toEqual([
      '/observability/agent',
      '/observability/analyses',
      '/observability/analyses/{analysisId}',
      '/observability/author',
      '/observability/breakdown',
      '/observability/requests',
      '/observability/series',
      '/observability/suggestions',
      '/observability/totals'
    ])
  })
})
