import { describe, expect, it } from 'vitest'
import { modelSpan, saved, useReaderFile } from './__tests__/fixture'

/** Gives each test its file, recorder and reader. */
const setup = useReaderFile()

/** A static-check step of one part of an analysis, holding `text` as the workflow records it. */
function checkSpan(id: string, analysisId: string, part: number, text: string, startedAt: string) {
  return {
    id,
    kind: 'local' as const,
    step: 'static-check',
    analysisId,
    chunkId: '0',
    part,
    startedAt,
    endedAt: startedAt,
    input: JSON.stringify({ text }),
    output: '[]'
  }
}

/** The Monday of the computer's week that holds `instant`, as `YYYY-MM-DD`. */
function localMonday(instant: string): string {
  const date = new Date(instant)
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7))
  return [monday.getFullYear(), monday.getMonth() + 1, monday.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

describe('createDuckDbReader author', () => {
  it('answers nothing, and no share, for an empty record', async () => {
    const { reader, recorder } = setup()
    await recorder.recordSpan(modelSpan('s1', { analysisId: 'a1' }))

    expect(await reader.author({})).toEqual({
      weeks: [],
      analyses: [],
      categories: [],
      headline: { acceptedShare: null, suggestionsPerThousandWords: null },
      previous: null
    })
  })

  it('counts per week of when each suggestion was made, with the latest decision of each', async () => {
    const { reader, recorder } = setup()
    // A Monday 03:30 UTC is still Sunday night where the computer is west of UTC: the week depends on the zone, and
    // the expected weeks are worked out in the same zone as the reader's.
    const monday = '2026-12-21T03:30:00.000Z'
    const earlier = '2026-12-09T10:00:00.000Z'
    await recorder.recordSpan(
      modelSpan('s1', { analysisId: 'a1', chunkId: '0', part: 0, startedAt: earlier, endedAt: earlier })
    )
    await recorder.recordSpan(
      modelSpan('s2', { analysisId: 'a1', chunkId: '0', part: 1, startedAt: monday, endedAt: monday })
    )
    await recorder.recordSuggestions([
      saved('g1', { part: 0, position: 0 }),
      saved('g2', { part: 0, position: 1 }),
      saved('g3', { part: 1 }),
      saved('g4', { part: 1, position: 1 }),
      saved('old', { analysisId: 'a0', case: null, origin: null })
    ])
    await recorder.recordDecision({
      id: 'd1',
      suggestionId: 'g1',
      action: 'reject',
      hasComment: false,
      createdAt: '2026-12-10T10:00:00.000Z'
    })
    await recorder.recordDecision({
      id: 'd2',
      suggestionId: 'g1',
      action: 'accept',
      hasComment: false,
      createdAt: '2026-12-11T10:00:00.000Z'
    })
    await recorder.recordDecision({
      id: 'd3',
      suggestionId: 'g3',
      action: 'reject',
      hasComment: false,
      createdAt: '2026-12-22T10:00:00.000Z'
    })

    const { weeks } = await reader.author({})

    expect(weeks).toEqual([
      { week: localMonday(earlier), accepted: 1, rejected: 0, notReviewed: 1 },
      { week: localMonday(monday), accepted: 0, rejected: 1, notReviewed: 1 }
    ])
  })

  it('lists the analyses with a static-check step, summing the words of their parts, oldest first', async () => {
    const { reader, recorder } = setup()
    await recorder.recordSpan(checkSpan('c1', 'a1', 0, 'uno dos  tres\ncuatro', '2026-12-10T10:00:00.000Z'))
    await recorder.recordSpan(checkSpan('c2', 'a1', 1, ' cinco\tseis ', '2026-12-10T10:00:05.000Z'))
    await recorder.recordSpan(checkSpan('c3', 'a2', 0, 'una dos', '2026-12-09T10:00:00.000Z'))
    // No static-check step (before the record started): left out, though it has suggestions.
    await recorder.recordSpan(modelSpan('m1', { analysisId: 'a3' }))
    await recorder.recordSuggestions([
      saved('g1', { analysisId: 'a1' }),
      saved('g2', { analysisId: 'a1', position: 1 }),
      saved('g3', { analysisId: 'a3' })
    ])

    const { analyses, headline } = await reader.author({})

    expect(analyses).toEqual([
      { analysisId: 'a2', startedAt: '2026-12-09T10:00:00.000Z', words: 2, suggestions: 0 },
      { analysisId: 'a1', startedAt: '2026-12-10T10:00:00.000Z', words: 6, suggestions: 2 }
    ])
    expect(headline.suggestionsPerThousandWords).toBeCloseTo((2 / 8) * 1000, 6)
  })

  it('leaves out an analysis with no words, so nothing divides by zero', async () => {
    const { reader, recorder } = setup()
    await recorder.recordSpan({ ...checkSpan('c1', 'a1', 0, '', '2026-12-10T10:00:00.000Z'), input: '{}' })
    await recorder.recordSpan(checkSpan('c2', 'a2', 0, '   ', '2026-12-10T11:00:00.000Z'))
    await recorder.recordSpan(checkSpan('c3', 'a3', 0, 'una dos', '2026-12-10T12:00:00.000Z'))
    await recorder.recordSuggestions([saved('g1', { analysisId: 'a1' }), saved('g3', { analysisId: 'a3' })])

    const { analyses, headline } = await reader.author({})

    expect(analyses.map((row) => row.analysisId)).toEqual(['a3'])
    expect(headline.suggestionsPerThousandWords).toBe(500)
  })

  it('counts per category, the most suggestions first, and gives the share accepted of the reviewed', async () => {
    const { reader, recorder } = setup()
    await recorder.recordSpan(modelSpan('s1', { analysisId: 'a1' }))
    await recorder.recordSuggestions([
      saved('g1', { category: 'estilo', position: 0 }),
      saved('g2', { category: 'estilo', position: 1 }),
      saved('g3', { category: 'estilo', position: 2 }),
      saved('g4', { category: 'gramatica', position: 3 }),
      saved('g5', { category: 'ortografia', position: 4 })
    ])
    const decide = (id: string, suggestionId: string, action: 'accept' | 'reject') =>
      recorder.recordDecision({
        id,
        suggestionId,
        action,
        hasComment: false,
        createdAt: '2026-12-10T10:00:00.000Z'
      })
    await decide('d1', 'g1', 'accept')
    await decide('d2', 'g2', 'accept')
    await decide('d3', 'g4', 'reject')

    const { categories, headline } = await reader.author({})

    expect(categories).toEqual([
      { category: 'estilo', suggestions: 3, accepted: 2, rejected: 0, notReviewed: 1 },
      { category: 'gramatica', suggestions: 1, accepted: 0, rejected: 1, notReviewed: 0 },
      { category: 'ortografia', suggestions: 1, accepted: 0, rejected: 0, notReviewed: 1 }
    ])
    expect(headline.acceptedShare).toBeCloseTo(2 / 3, 6)
  })

  it('keeps to the period and the document, and compares with the period before', async () => {
    const { reader, recorder } = setup()
    const make = async (analysisId: string, documentKey: string, day: string, text: string) => {
      const at = `2026-12-${day}T10:00:00.000Z`
      await recorder.recordSpan({ ...checkSpan(`c-${analysisId}`, analysisId, 0, text, at), documentKey })
      await recorder.recordSpan(
        modelSpan(`m-${analysisId}`, {
          analysisId,
          chunkId: '0',
          part: 0,
          documentKey,
          startedAt: at,
          endedAt: at
        })
      )
    }
    await make('now', 'doc-1', '12', 'a b c d')
    await make('now-other', 'doc-2', '12', 'a b')
    await make('before', 'doc-1', '05', 'a b c d e f g h')
    await recorder.recordSuggestions([
      saved('n1', { analysisId: 'now', position: 0 }),
      saved('n2', { analysisId: 'now', position: 1 }),
      saved('o1', { analysisId: 'now-other' }),
      saved('b1', { analysisId: 'before', position: 0 }),
      saved('b2', { analysisId: 'before', position: 1 })
    ])
    const decide = (id: string, suggestionId: string, action: 'accept' | 'reject') =>
      recorder.recordDecision({
        id,
        suggestionId,
        action,
        hasComment: false,
        createdAt: '2026-12-13T10:00:00.000Z'
      })
    await decide('d1', 'n1', 'accept')
    await decide('d2', 'n2', 'accept')
    await decide('d3', 'b1', 'accept')
    await decide('d4', 'b2', 'reject')

    const result = await reader.author({
      from: '2026-12-11T00:00:00.000Z',
      to: '2026-12-18T00:00:00.000Z',
      documentKey: 'doc-1'
    })

    expect(result.analyses.map((row) => row.analysisId)).toEqual(['now'])
    expect(result.categories).toEqual([
      { category: 'gramatica', suggestions: 2, accepted: 2, rejected: 0, notReviewed: 0 }
    ])
    expect(result.headline).toEqual({ acceptedShare: 1, suggestionsPerThousandWords: 500 })
    expect(result.previous).toEqual({ acceptedShare: 0.5, suggestionsPerThousandWords: 250 })
  })

  it('answers empty results when there is no file', async () => {
    const { reader } = setup()

    expect((await reader.author({})).weeks).toEqual([])
  })
})
