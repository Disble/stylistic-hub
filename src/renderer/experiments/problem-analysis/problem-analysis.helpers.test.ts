import { describe, expect, it } from 'vitest'
import { recordedDetail } from '../../datasets/recorded-parts/recorded-parts.fixtures'
import { openedOf, startedOf } from './problem-analysis.helpers'

describe('startedOf', () => {
  it('is the first instant a step of the analysis started, and nothing for one with no steps', () => {
    const detail = recordedDetail()

    expect(startedOf(detail)).toBe(detail.spans.map(({ startedAt }) => startedAt).sort()[0])
    expect(startedOf({ ...detail, spans: [] })).toBeUndefined()
  })
})

describe('openedOf', () => {
  it('names the analysis as the Datasets screens do, and says "before the record" when it has no steps', () => {
    const detail = recordedDetail()

    expect(openedOf(detail)).toMatchObject({ analysisId: detail.analysisId })
    expect(openedOf({ ...detail, spans: [] }).moment).toBe(openedOf({ ...detail, spans: [] }).day)
  })
})
