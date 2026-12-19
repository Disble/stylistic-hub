import { describe, expect, it } from 'vitest'
import { customRange, periodRange, previousRange, rangeDays } from './period.helpers'

/** An instant in the afternoon of 18 December 2026, UTC. */
const NOW = new Date('2026-12-18T15:30:00Z')

describe('periodRange', () => {
  it('covers the last 30 days, today included, from midnight to midnight UTC', () => {
    expect(periodRange('30 days', NOW)).toEqual({
      from: '2026-11-19T00:00:00.000Z',
      to: '2026-12-19T00:00:00.000Z'
    })
  })

  it('covers the last 7 days', () => {
    expect(periodRange('7 days', NOW)).toEqual({
      from: '2026-12-12T00:00:00.000Z',
      to: '2026-12-19T00:00:00.000Z'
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
  it('includes the whole of the last day, as the API excludes its end', () => {
    expect(customRange('2026-12-01', '2026-12-03')).toEqual({
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-04T00:00:00.000Z'
    })
    expect(customRange('2026-12-03', '2026-12-03')).toEqual({
      from: '2026-12-03T00:00:00.000Z',
      to: '2026-12-04T00:00:00.000Z'
    })
  })

  it('is nothing until both dates are set and in order', () => {
    expect(customRange('', '2026-12-03')).toBeUndefined()
    expect(customRange('2026-12-01', '')).toBeUndefined()
    expect(customRange('2026-12-05', '2026-12-03')).toBeUndefined()
  })
})

describe('rangeDays', () => {
  it('counts the days of a bounded range and nothing for an open one', () => {
    expect(rangeDays({ from: '2026-12-01T00:00:00.000Z', to: '2026-12-11T00:00:00.000Z' })).toBe(10)
    expect(rangeDays({})).toBeUndefined()
  })
})
