import { describe, expect, it } from 'vitest'
import { weekBars, weekCaption } from './accepted-per-week.helpers'

/** The headline of a period where 71% of the reviewed suggestions were accepted. */
const HEADLINE = { acceptedShare: 0.714, suggestionsPerThousandWords: null }

describe('weekCaption', () => {
  it('gives the share accepted of the period and of the one before', () => {
    const previous = { acceptedShare: 0.66, suggestionsPerThousandWords: null }

    expect(weekCaption({ headline: HEADLINE, previous, against: '30 days before' })).toBe(
      '71% of the suggestions you reviewed were accepted · 66% in the 30 days before'
    )
  })

  it('leaves the period before out when there is none, or nothing was reviewed in it', () => {
    const none = { acceptedShare: null, suggestionsPerThousandWords: null }

    expect(weekCaption({ headline: HEADLINE, previous: null, against: undefined })).toBe(
      '71% of the suggestions you reviewed were accepted'
    )
    expect(weekCaption({ headline: HEADLINE, previous: none, against: '30 days before' })).toBe(
      '71% of the suggestions you reviewed were accepted'
    )
  })

  it('says so when nothing was reviewed', () => {
    const none = { acceptedShare: null, suggestionsPerThousandWords: null }

    expect(weekCaption({ headline: none, previous: null, against: undefined })).toBe(
      'No suggestion reviewed yet in this period'
    )
  })
})

describe('weekBars', () => {
  it('stacks each week accepted, rejected and not reviewed, naming the week and the share accepted', () => {
    const [bar, quiet] = weekBars([
      { week: '2026-12-07', accepted: 3, rejected: 1, notReviewed: 2 },
      { week: '2026-12-14', accepted: 0, rejected: 0, notReviewed: 4 }
    ])

    expect(bar?.xAxisPoint).toBe('Week of Dec 7')
    expect(bar?.chartData.map((point) => [point.legend, point.data])).toEqual([
      ['Accepted', 3],
      ['Rejected', 1],
      ['Not reviewed yet', 2]
    ])
    expect(bar?.chartData.at(-1)?.barLabel).toBe('75%')
    expect(quiet?.chartData.at(-1)?.barLabel).toBe('–')
  })
})
