import { describe, expect, it } from 'vitest'
import { categoryLabel, categoryStack, decisionShares, segmentWidths } from './category-table.helpers'

/** A category with 8 decided suggestions of 20. */
const ESTILO = { category: 'estilo', suggestions: 20, accepted: 6, rejected: 2, notReviewed: 12 }
/** A category where nothing was reviewed yet. */
const NEW = { category: 'lexico', suggestions: 3, accepted: 0, rejected: 0, notReviewed: 3 }

describe('decisionShares', () => {
  it('gives the share accepted and rejected of what was reviewed', () => {
    expect(decisionShares(ESTILO)).toEqual({ accepted: '75%', rejected: '25%' })
  })

  it('gives a dash for both when nothing was reviewed', () => {
    expect(decisionShares(NEW)).toEqual({ accepted: '–', rejected: '–' })
  })
})

describe('segmentWidths', () => {
  it('sizes accepted, rejected and not reviewed against the longest bar', () => {
    expect(segmentWidths(ESTILO, 40)).toEqual([15, 5, 30])
  })
})

describe('categoryStack', () => {
  it('names the category and counts what was decided, in the colours of the bar', () => {
    const stack = categoryStack(ESTILO)

    expect(stack.xAxisPoint).toBe('estilo')
    expect(stack.chartData.map((point) => [point.legend, point.data])).toEqual([
      ['Accepted', 6],
      ['Rejected', 2],
      ['Not reviewed yet', 12]
    ])
  })
})

describe('categoryLabel', () => {
  it('says every count in words', () => {
    expect(categoryLabel(ESTILO)).toBe('estilo: 20 suggestions, 6 accepted, 2 rejected, 12 not reviewed yet')
  })
})
