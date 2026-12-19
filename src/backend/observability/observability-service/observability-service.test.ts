import { describe, expect, it, vi } from 'vitest'
import type { Analysis } from '../../analysis/analysis'
import type { StoredDocument } from '../../ports/document-repository'
import type {
  ObservabilityReader,
  RecordedAnalysis,
  RecordedAnalysisDetail,
  RecordedRequest,
  RecordedSuggestion
} from '../../ports/observability-reader'
import { createObservabilityService } from './observability-service'

/** The first page of a list. */
const paging = { limit: 50, offset: 0 }

/** The hub database as the service reads it: two analyses and one titled document. */
const hub = {
  analyses: {
    get: (id: string) =>
      id === 'known' ? ({ id, documentId: 'doc-1', status: 'completed' } as Analysis) : undefined
  },
  documents: {
    get: (key: string) =>
      key === 'doc-1' ? ({ documentKey: key, title: 'Mi novela' } as StoredDocument) : undefined
  }
}

/** A recorded analysis with the fields a test does not look at. */
const analysisRow = (analysisId: string, documentKey: string | null): RecordedAnalysis => ({
  analysisId,
  startedAt: null,
  documentKey,
  parts: 0,
  requests: 0,
  tokens: 0,
  cost: 0,
  suggestions: 0,
  accepted: 0,
  rejected: 0,
  durationMs: 0
})

/** A reader that answers what a test gives it and nothing else. */
const readerOf = (answers: Partial<ObservabilityReader>) => answers as ObservabilityReader

describe('createObservabilityService', () => {
  it('adds the status and the document title to each analysis, null where the hub has none', async () => {
    const reader = readerOf({
      analyses: async () => ({
        total: 3,
        items: [analysisRow('known', 'doc-1'), analysisRow('gone', 'doc-gone'), analysisRow('kept', null)]
      })
    })

    const { items, total } = await createObservabilityService({ reader, ...hub }).analyses({}, {}, paging)

    expect(total).toBe(3)
    expect(items.map((item) => [item.status, item.documentTitle])).toEqual([
      ['completed', 'Mi novela'],
      [null, null],
      [null, null]
    ])
  })

  it('takes the document of an analysis with no steps from the hub database', async () => {
    const reader = readerOf({ analyses: async () => ({ total: 1, items: [analysisRow('known', null)] }) })

    const { items } = await createObservabilityService({ reader, ...hub }).analyses({}, {}, paging)

    expect(items[0]).toMatchObject({ documentKey: 'doc-1', documentTitle: 'Mi novela' })
  })

  it('adds the document title to requests and suggestions', async () => {
    const reader = readerOf({
      requests: async () => ({
        total: 1,
        cost: 1.5,
        tokens: 20,
        suggestions: 3,
        rejected: 1,
        items: [{ id: 's1', documentKey: 'doc-1' } as RecordedRequest]
      }),
      suggestions: async () => ({
        total: 1,
        requests: 4,
        analyses: 2,
        items: [{ id: 'g1', documentKey: null } as RecordedSuggestion]
      })
    })
    const service = createObservabilityService({ reader, ...hub })

    const requests = await service.requests({}, {}, paging)
    expect(requests.items[0]?.documentTitle).toBe('Mi novela')
    expect([requests.cost, requests.tokens, requests.suggestions, requests.rejected]).toEqual([1.5, 20, 3, 1])
    const suggestions = await service.suggestions({}, {}, paging)
    expect(suggestions.items[0]?.documentTitle).toBeNull()
    expect([suggestions.requests, suggestions.analyses]).toEqual([4, 2])
  })

  it('gives each document its title in a breakdown by document, and no title in any other', async () => {
    const row = {
      key: 'doc-1',
      requests: 1,
      tokens: 1,
      cost: 1,
      suggestions: 0,
      accepted: 0,
      rejected: 0,
      firstSeen: null,
      lastSeen: null,
      step: null,
      previous: null
    }
    const reader = readerOf({
      breakdown: async () => [row, { ...row, key: 'doc-gone' }, { ...row, key: null }]
    })
    const service = createObservabilityService({ reader, ...hub })

    expect((await service.breakdown({}, 'document')).map((item) => item.title)).toEqual([
      'Mi novela',
      null,
      null
    ])
    expect((await service.breakdown({}, 'model')).map((item) => item.title)).toEqual([null, null, null])
  })

  it('hands the filters, the query and the paging to the reader as they came', async () => {
    const requests = vi.fn(async () => ({
      total: 0,
      cost: 0,
      tokens: 0,
      suggestions: 0,
      rejected: 0,
      items: []
    }))
    const totals = vi.fn(async () => ({}) as never)
    const service = createObservabilityService({ reader: readerOf({ requests, totals }), ...hub })

    await service.requests({ model: 'm' }, { search: 'x', sort: 'duration' }, { limit: 7, offset: 3 })
    await service.totals({ step: 'correction' })

    expect(requests).toHaveBeenCalledWith(
      { model: 'm' },
      { search: 'x', sort: 'duration' },
      { limit: 7, offset: 3 }
    )
    expect(totals).toHaveBeenCalledWith({ step: 'correction' })
  })

  it('answers the detail of an analysis with its status and title', async () => {
    const detail: RecordedAnalysisDetail = {
      analysisId: 'known',
      documentKey: 'doc-1',
      spans: [],
      suggestions: []
    }
    const service = createObservabilityService({ reader: readerOf({ analysis: async () => detail }), ...hub })

    expect(await service.analysis('known')).toEqual({
      ...detail,
      status: 'completed',
      documentTitle: 'Mi novela'
    })
  })

  it('answers an analysis only the hub database knows with no steps, and nothing for one nobody knows', async () => {
    const service = createObservabilityService({
      reader: readerOf({ analysis: async () => undefined }),
      ...hub
    })

    expect(await service.analysis('known')).toMatchObject({
      status: 'completed',
      documentKey: 'doc-1',
      spans: [],
      suggestions: []
    })
    expect(await service.analysis('nobody')).toBeUndefined()
  })
})
