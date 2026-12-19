import { describe, expect, it } from 'vitest'
import {
  analysisBar,
  dateTicks,
  linePoints,
  perThousand,
  wordsCaption
} from './suggestions-per-words.helpers'

/** Three analyses a few days apart. */
const ANALYSES = [
  { analysisId: 'a1', startedAt: '2026-12-01T10:00:00.000Z', words: 500, suggestions: 10 },
  { analysisId: 'a2', startedAt: '2026-12-05T10:00:00.000Z', words: 250, suggestions: 2 },
  { analysisId: 'a3', startedAt: '2026-12-09T10:00:00.000Z', words: 1000, suggestions: 16 }
]

describe('perThousand', () => {
  it('divides the suggestions by the words and scales them to 1,000', () => {
    expect(ANALYSES.map(perThousand)).toEqual([20, 8, 16])
  })
})

describe('wordsCaption', () => {
  it('gives the figure of the period and of the one before, rounded', () => {
    const headline = { acceptedShare: null, suggestionsPerThousandWords: 15.6 }
    const previous = { acceptedShare: null, suggestionsPerThousandWords: 21.2 }

    expect(wordsCaption({ headline, previous, against: '30 days before' })).toBe(
      '16 in this period · 21 in the 30 days before'
    )
  })

  it('leaves the period before out when there is none', () => {
    const headline = { acceptedShare: null, suggestionsPerThousandWords: 15.6 }
    const none = { acceptedShare: null, suggestionsPerThousandWords: null }

    expect(wordsCaption({ headline, previous: null, against: undefined })).toBe('16 in this period')
    expect(wordsCaption({ headline, previous: none, against: '7 days before' })).toBe('16 in this period')
  })

  it('says so when no analysis has a text', () => {
    const none = { acceptedShare: null, suggestionsPerThousandWords: null }

    expect(wordsCaption({ headline: none, previous: null, against: undefined })).toBe(
      'No analysis with a text yet in this period'
    )
  })
})

describe('linePoints', () => {
  it('puts each analysis at its start, with its figure', () => {
    expect(linePoints(ANALYSES).map((point) => [(point.x as Date).toISOString(), point.y])).toEqual([
      ['2026-12-01T10:00:00.000Z', 20],
      ['2026-12-05T10:00:00.000Z', 8],
      ['2026-12-09T10:00:00.000Z', 16]
    ])
  })
})

describe('dateTicks', () => {
  it('names five evenly spaced dates from the first analysis to the last', () => {
    expect(dateTicks(ANALYSES).map((date) => date.toISOString().slice(0, 10))).toEqual([
      '2026-12-01',
      '2026-12-03',
      '2026-12-05',
      '2026-12-07',
      '2026-12-09'
    ])
  })

  it('names one date for one analysis', () => {
    expect(dateTicks(ANALYSES.slice(0, 1))).toHaveLength(1)
  })
})

describe('analysisBar', () => {
  it('gives the figures of the analysis drawn at an instant', () => {
    const bar = analysisBar(ANALYSES, Date.parse('2026-12-05T10:00:00.000Z'))

    expect(bar?.chartData.map((point) => [point.legend, point.yAxisCalloutData ?? point.data])).toEqual([
      ['Per 1,000 words', '8.0'],
      ['Suggestions', 2],
      ['Words', 250]
    ])
  })

  it('gives nothing where no analysis is drawn', () => {
    expect(analysisBar(ANALYSES, 0)).toBeUndefined()
  })
})
