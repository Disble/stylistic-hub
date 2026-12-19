import { describe, expect, it } from 'vitest'
import type { DuckDbRecorder } from '../recorder'
import { modelSpan, saved, useReaderFile } from './__tests__/fixture'

/** Gives each test its file, recorder and reader. */
const setup = useReaderFile()

/** The first page of a list. */
const first = { limit: 50, offset: 0 }

/** Only what the latest analysis of each document produced. */
const latest = { analysis: 'latest' as const }

/**
 * Document `doc-1` analysed three times (`r1`, `r2`, `r3`) and `doc-2` once (`r4`); the run that started last
 * is written in the middle on purpose, so the order the rows were written in decides nothing. Each run has one
 * correction request and one suggestion (`r3` has two, one decided twice).
 */
async function fillRuns(recorder: DuckDbRecorder): Promise<void> {
  const runs = [
    ['r1', 'doc-1', '2026-12-01T10:00:00.000Z'],
    ['r3', 'doc-1', '2026-12-03T10:00:00.000Z'],
    ['r2', 'doc-1', '2026-12-02T10:00:00.000Z'],
    ['r4', 'doc-2', '2026-12-01T09:00:00.000Z']
  ] as const
  for (const [analysisId, documentKey, startedAt] of runs) {
    await recorder.recordSpan(
      modelSpan(`s-${analysisId}`, {
        analysisId,
        chunkId: '0',
        part: 0,
        documentKey,
        startedAt,
        endedAt: startedAt.replace(':00:00.000Z', ':00:05.000Z'),
        inputTokens: 10
      })
    )
    await recorder.recordSuggestions([saved(`g-${analysisId}`, { analysisId })])
  }
  await recorder.recordSuggestions([saved('g-r3-b', { analysisId: 'r3', position: 1 })])
  await recorder.recordDecision({
    id: 'd1',
    suggestionId: 'g-r3',
    action: 'reject',
    hasComment: false,
    createdAt: '2026-12-03T11:00:00.000Z'
  })
  await recorder.recordDecision({
    id: 'd2',
    suggestionId: 'g-r3',
    action: 'accept',
    hasComment: false,
    createdAt: '2026-12-03T12:00:00.000Z'
  })
  await recorder.recordDecision({
    id: 'd3',
    suggestionId: 'g-r3-b',
    action: 'reject',
    hasComment: false,
    createdAt: '2026-12-03T12:00:00.000Z'
  })
}

describe('createDuckDbReader latest analysis', () => {
  it('lists the newest run of each document, whatever the order they were written in', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)

    const { items } = await reader.analyses(latest, {}, first)

    expect(items.map((item) => item.analysisId)).toEqual(['r3', 'r4'])
  })

  it('lists every run when the filter is left out', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)

    const { total } = await reader.analyses({}, {}, first)

    expect(total).toBe(4)
  })

  it('keeps the newest run of the one document chosen', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)

    const { items } = await reader.analyses({ ...latest, documentKey: 'doc-1' }, {}, first)

    expect(items.map((item) => item.analysisId)).toEqual(['r3'])
  })

  it('lists the model calls of the newest runs only', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)

    const { items } = await reader.requests(latest, {}, first)

    expect(items.map((item) => item.analysisId)).toEqual(['r3', 'r4'])
  })

  it('lists the suggestions of the newest runs only', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)

    const { items } = await reader.suggestions(latest, {}, first)

    expect(items.map((item) => item.id).sort()).toEqual(['g-r3', 'g-r3-b', 'g-r4'])
  })

  it('adds up the totals of the newest runs only', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)

    const totals = await reader.totals(latest)

    expect([totals.analyses, totals.requests, totals.suggestions, totals.accepted, totals.rejected]).toEqual([
      2, 2, 3, 1, 1
    ])
  })

  it('counts the analyses the filters leave, the ones with suggestions and no step included', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)
    await recorder.recordSuggestions([saved('g-old', { analysisId: 'old' })])

    const totals = await reader.totals({})

    expect(totals.analyses).toBe(5)
  })

  it('counts what was accepted and rejected in each analysis by the latest decision of each suggestion', async () => {
    const { reader, recorder } = setup()
    await fillRuns(recorder)

    const { items } = await reader.analyses({}, {}, first)

    const counts = Object.fromEntries(items.map((item) => [item.analysisId, [item.accepted, item.rejected]]))
    expect(counts).toEqual({ r1: [0, 0], r2: [0, 0], r3: [1, 1], r4: [0, 0] })
  })
})
