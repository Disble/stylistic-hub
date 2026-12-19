import { describe, expect, it } from 'vitest'
import type { DuckDbRecorder } from '../recorder'
import { modelSpan, saved, useReaderFile } from './__tests__/fixture'

/** Gives each test its file, recorder and reader. */
const setup = useReaderFile()

/** The first page of a list. */
const first = { limit: 50, offset: 0 }

/**
 * One analysis, three parts: `s1` wrote `g1` (error, gramatica, high) and `g2` (mejora, estilo, low); `s2` wrote
 * `g3` (error, ortografia, medium); part 2 was tried twice and only the later try, `s4`, owns `g4` (variante,
 * estilo, low).
 */
async function fillKinds(recorder: DuckDbRecorder): Promise<void> {
  const at = (minute: number) => ({
    startedAt: `2026-12-10T10:0${minute}:00.000Z`,
    endedAt: `2026-12-10T10:0${minute}:04.000Z`
  })
  const part = (number: number) => ({ analysisId: 'a1', chunkId: '0', part: number, documentKey: 'doc-1' })
  await recorder.recordSpan(modelSpan('s1', { ...part(0), ...at(0), inputTokens: 10, cost: 1 }))
  await recorder.recordSpan(modelSpan('s2', { ...part(1), ...at(1), inputTokens: 20, cost: 2 }))
  await recorder.recordSpan(modelSpan('s3', { ...part(2), ...at(2), inputTokens: 40, cost: 4 }))
  await recorder.recordSpan(modelSpan('s4', { ...part(2), ...at(3), inputTokens: 80, cost: 8 }))
  await recorder.recordSuggestions([
    saved('g1', { part: 0, position: 0, case: 'error', category: 'gramatica', severity: 'high' }),
    saved('g2', { part: 0, position: 1, case: 'mejora', category: 'estilo', severity: 'low' }),
    saved('g3', { part: 1, case: 'error', category: 'ortografia', severity: 'medium' }),
    saved('g4', { part: 2, case: 'variante', category: 'estilo', severity: 'low' })
  ])
  await recorder.recordDecision({
    id: 'd1',
    hasComment: false,
    suggestionId: 'g2',
    action: 'accept',
    createdAt: '2026-12-10T11:00:00.000Z'
  })
  await recorder.recordDecision({
    id: 'd2',
    hasComment: false,
    suggestionId: 'g4',
    action: 'reject',
    createdAt: '2026-12-10T11:00:00.000Z'
  })
}

describe('createDuckDbReader breakdown by category and severity', () => {
  it.each([
    [
      'category',
      [
        ['estilo', 2, 1, 1],
        ['gramatica', 1, 0, 0],
        ['ortografia', 1, 0, 0]
      ]
    ],
    [
      'severity',
      [
        ['high', 1, 0, 0],
        ['low', 2, 1, 1],
        ['medium', 1, 0, 0]
      ]
    ]
  ] as const)('counts suggestions, and no request, per %s, as a case does', async (by, expected) => {
    const { reader, recorder } = setup()
    await fillKinds(recorder)

    const rows = await reader.breakdown({}, by)

    expect(rows.map((row) => [row.key, row.suggestions, row.accepted, row.rejected]).sort()).toEqual(
      expected.map((row) => [...row])
    )
    expect(rows.every((row) => row.requests === 0 && row.tokens === 0)).toBe(true)
    expect(
      rows.every((row) => row.firstSeen === null && row.lastSeen !== undefined && row.step === null)
    ).toBe(true)
  })

  it('groups by case as before', async () => {
    const { reader, recorder } = setup()
    await fillKinds(recorder)

    const rows = await reader.breakdown({}, 'case')

    expect(rows.map((row) => [row.key, row.requests, row.suggestions]).sort()).toEqual([
      ['error', 0, 2],
      ['mejora', 0, 1],
      ['variante', 0, 1]
    ])
  })

  it('keeps the previous period beside each value', async () => {
    const { reader, recorder } = setup()
    await fillKinds(recorder)

    const rows = await reader.breakdown(
      { from: '2026-12-10T00:00:00.000Z', to: '2026-12-11T00:00:00.000Z' },
      'severity'
    )

    expect(rows.find((row) => row.key === 'low')?.previous).toEqual(
      expect.objectContaining({ suggestions: 0 })
    )
  })
})

describe('createDuckDbReader filters by category and severity', () => {
  it.each([
    ['a category', { category: 'estilo' }, ['s4', 's1'], ['g4', 'g2']],
    ['a severity', { severity: 'medium' }, ['s2'], ['g3']],
    [
      'a category and a severity of one suggestion',
      { category: 'estilo', severity: 'low' },
      ['s4', 's1'],
      ['g4', 'g2']
    ],
    [
      'a category and a severity of two suggestions of one request',
      { category: 'estilo', severity: 'high' },
      [],
      []
    ],
    ['a category and a case', { category: 'estilo', case: 'variante' as const }, ['s4'], ['g4']],
    ['a case, as before', { case: 'error' as const }, ['s2', 's1'], ['g3', 'g1']],
    ['a category nothing has', { category: 'lexico' }, [], []]
  ])(
    'keeps what matches %s on every route that takes the filters',
    async (_name, filter, requests, suggestions) => {
      const { reader, recorder } = setup()
      await fillKinds(recorder)

      const totals = await reader.totals(filter)
      const listedRequests = await reader.requests(filter, {}, first)
      const listedSuggestions = await reader.suggestions(filter, {}, first)
      const analyses = await reader.analyses(filter, {}, first)
      const series = await reader.series(filter)
      const byModel = await reader.breakdown(filter, 'step')

      expect(listedRequests.items.map((item) => item.id)).toEqual(requests)
      expect(listedSuggestions.items.map((item) => item.id)).toEqual(suggestions)
      expect([totals.requests, totals.suggestions]).toEqual([requests.length, suggestions.length])
      expect(series.reduce((sum, row) => sum + row.inputTokens, 0)).toBe(
        listedRequests.items.reduce((sum, item) => sum + item.tokens, 0)
      )
      expect(byModel.reduce((sum, row) => sum + row.requests, 0)).toBe(requests.length)
      expect(analyses.items.map((item) => item.analysisId)).toEqual(requests.length === 0 ? [] : ['a1'])
    }
  )
})
