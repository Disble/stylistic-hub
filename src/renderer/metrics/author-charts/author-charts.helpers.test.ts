import { describe, expect, it } from 'vitest'
import { percent, versus } from './author-charts.helpers'

describe('percent', () => {
  it('writes a share as a whole percentage, and a dash where there is none', () => {
    expect(percent(0.714)).toBe('71%')
    expect(percent(1)).toBe('100%')
    expect(percent(null)).toBe('–')
  })
})

describe('versus', () => {
  it('names the period before and what it came to', () => {
    expect(versus('66%', '30 days before')).toBe(' · 66% in the 30 days before')
  })

  it('says nothing when the period has no period before, or it has no figure', () => {
    expect(versus('66%', undefined)).toBe('')
    expect(versus(null, '30 days before')).toBe('')
  })
})
