import { describe, expect, it } from 'vitest'
import { joinTitles } from './model-breakdown.helpers'

describe('joinTitles', () => {
  it('joins titles as prose: one alone, two with "and", more with commas before the last "and"', () => {
    expect(joinTitles([])).toBe('')
    expect(joinTitles(['Style review'])).toBe('Style review')
    expect(joinTitles(['Style review', 'Learn your style'])).toBe('Style review and Learn your style')
    expect(joinTitles(['A', 'B', 'C'])).toBe('A, B and C')
  })
})
