import { describe, expect, it } from 'vitest'
import { customRange, periodLabel, periodRange, previousRange, rangeDays } from './period.helpers'

/** An instant in the afternoon of 18 December 2026 on this computer's clock. */
const NOW = new Date(2026, 11, 18, 15, 30)

describe('periodRange', () => {
  it("covers the last 30 days, today included, from the computer's midnight to its midnight", () => {
    expect(periodRange('30 days', NOW)).toEqual({
      from: new Date(2026, 10, 19).toISOString(),
      to: new Date(2026, 11, 19).toISOString()
    })
  })

  it('covers the last 7 days', () => {
    expect(periodRange('7 days', NOW)).toEqual({
      from: new Date(2026, 11, 12).toISOString(),
      to: new Date(2026, 11, 19).toISOString()
    })
  })

  it("keeps today the computer's day from just after midnight to just before the next", () => {
    for (const now of [new Date(2026, 11, 18, 0, 1), new Date(2026, 11, 18, 23, 59)])
      expect(periodRange('7 days', now).to).toBe(new Date(2026, 11, 19).toISOString())
  })

  it('counts its days across the clock change of a month', () => {
    expect(periodRange('30 days', new Date(2026, 2, 31, 12))).toEqual({
      from: new Date(2026, 2, 2).toISOString(),
      to: new Date(2026, 3, 1).toISOString()
    })
  })

  it('leaves both bounds out for All', () => {
    expect(periodRange('All', NOW)).toEqual({})
  })
})

describe('previousRange', () => {
  it('is the period of equal length just before', () => {
    expect(previousRange({ from: '2026-11-19T00:00:00.000Z', to: '2026-12-19T00:00:00.000Z' })).toEqual({
      from: '2026-10-20T00:00:00.000Z',
      to: '2026-11-19T00:00:00.000Z'
    })
  })

  it('is nothing when the period has no bounds', () => {
    expect(previousRange({})).toBeUndefined()
  })
})

describe('customRange', () => {
  it("runs from the computer's midnight of the first day to its midnight after the last, whatever the zone", () => {
    expect(customRange('2026-12-01', '2026-12-03')).toEqual({
      from: new Date(2026, 11, 1).toISOString(),
      to: new Date(2026, 11, 4).toISOString()
    })
    expect(customRange('2026-12-03', '2026-12-03')).toEqual({
      from: new Date(2026, 11, 3).toISOString(),
      to: new Date(2026, 11, 4).toISOString()
    })
    expect(customRange('2026-12-31', '2026-12-31')).toEqual({
      from: new Date(2026, 11, 31).toISOString(),
      to: new Date(2027, 0, 1).toISOString()
    })
  })

  it('is nothing until both dates are set and in order', () => {
    expect(customRange('', '2026-12-03')).toBeUndefined()
    expect(customRange('2026-12-01', '')).toBeUndefined()
    expect(customRange('2026-12-05', '2026-12-03')).toBeUndefined()
    expect(customRange('soon', '2026-12-03')).toBeUndefined()
    expect(customRange('2026-12-01', '2026-13-45')).toBeUndefined()
  })
})

describe('rangeDays', () => {
  it('counts the days of a bounded range and nothing for an open one', () => {
    expect(rangeDays({ from: '2026-12-01T00:00:00.000Z', to: '2026-12-11T00:00:00.000Z' })).toBe(10)
    expect(rangeDays({})).toBeUndefined()
  })
})

describe('periodLabel', () => {
  it('names the 7 and 30 day periods as the filter chip does', () => {
    expect(periodLabel(periodRange('30 days', NOW), NOW)).toBe('Last 30 days')
    expect(periodLabel(periodRange('7 days', NOW), NOW)).toBe('Last 7 days')
  })

  it('writes the first and last day of any other bounded range', () => {
    expect(periodLabel(customRange('2026-12-01', '2026-12-10')!, NOW)).toBe('Dec 1 – Dec 10')
    expect(periodLabel(customRange('2026-12-18', '2026-12-18')!, NOW)).toBe('Dec 18 – Dec 18')
  })

  it('says all time for a range with no bounds', () => {
    expect(periodLabel({}, NOW)).toBe('All time')
  })
})
