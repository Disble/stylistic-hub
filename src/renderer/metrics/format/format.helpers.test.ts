import { describe, expect, it } from 'vitest'
import {
  formatChange,
  formatCost,
  formatCount,
  formatDay,
  formatLocalDay,
  formatDuration,
  formatMoment,
  formatRowTokens,
  formatStepTokens,
  formatPointsChange,
  formatTokens
} from './format.helpers'

describe('formatTokens', () => {
  it('writes thousands as K and millions with one decimal, as the mockups do', () => {
    expect(formatTokens(358_000)).toBe('358K')
    expect(formatTokens(5_400_000)).toBe('5.4M')
    expect(formatTokens(9_000_000)).toBe('9.0M')
    expect(formatTokens(67_500)).toBe('68K')
    expect(formatTokens(0)).toBe('0')
  })

  it('keeps a count below a thousand as it is', () => {
    expect(formatTokens(412)).toBe('412')
  })
})

describe('formatCost', () => {
  it('writes dollars with cents', () => {
    expect(formatCost(0.206)).toBe('$0.21')
    expect(formatCost(25.87)).toBe('$25.87')
    expect(formatCost(0)).toBe('$0.00')
  })
})

describe('formatCount', () => {
  it('groups thousands', () => {
    expect(formatCount(145)).toBe('145')
    expect(formatCount(12_345)).toBe('12,345')
  })
})

describe('formatChange', () => {
  it('writes the percentage against the period before, signed', () => {
    expect(formatChange(109, 100)).toBe('+9%')
    expect(formatChange(96, 100)).toBe('-4%')
  })

  it('says same when nothing moved and New when there was nothing before', () => {
    expect(formatChange(5, 5)).toBe('same')
    expect(formatChange(1001, 1000)).toBe('same')
    expect(formatChange(3, 0)).toBe('New')
  })

  it('says same when both periods are empty', () => {
    expect(formatChange(0, 0)).toBe('same')
  })
})

describe('formatPointsChange', () => {
  it('writes percentage points, with pt for one', () => {
    expect(formatPointsChange(73, 70)).toBe('+3 pts')
    expect(formatPointsChange(75, 76)).toBe('-1 pt')
    expect(formatPointsChange(70, 70)).toBe('same')
  })
})

describe('formatDuration', () => {
  it('writes seconds, minutes and tenths as the analysis detail does', () => {
    expect(formatDuration(400)).toBe('0.4 s')
    expect(formatDuration(58_000)).toBe('58 s')
    expect(formatDuration(125_000)).toBe('2 min 5 s')
  })
})

describe('formatDay', () => {
  it('writes the UTC day of an instant as the mockups do', () => {
    expect(formatDay('2026-12-02T23:30:00.000Z')).toBe('Dec 2')
    expect(formatDay('2026-11-19')).toBe('Nov 19')
  })
})

describe('formatLocalDay', () => {
  it("writes the day of an instant on the computer's clock, not UTC's", () => {
    expect(formatLocalDay(new Date(2026, 11, 2, 23, 30).toISOString())).toBe('Dec 2')
    expect(formatLocalDay(new Date(2026, 11, 3, 0, 30).toISOString())).toBe('Dec 3')
  })
})

describe('formatMoment', () => {
  it('writes the local day and 24-hour time of an instant as the Explore mockup does', () => {
    expect(formatMoment(new Date(2026, 11, 17, 19, 9).toISOString())).toBe('Dec 17, 19:09')
    expect(formatMoment(new Date(2026, 11, 18, 0, 5).toISOString())).toBe('Dec 18, 00:05')
  })
})

describe('formatRowTokens', () => {
  it('keeps one decimal under 100K, where a row is small enough for it to matter', () => {
    expect(formatRowTokens(412)).toBe('412')
    expect(formatRowTokens(41_800)).toBe('41.8K')
    expect(formatRowTokens(98_300)).toBe('98.3K')
  })

  it('writes whole thousands from 100K and millions with one decimal', () => {
    expect(formatRowTokens(139_000)).toBe('139K')
    expect(formatRowTokens(213_600)).toBe('214K')
    expect(formatRowTokens(5_400_000)).toBe('5.4M')
  })
})

describe('formatStepTokens', () => {
  it('writes every count under 100K in thousands with one decimal, as the analysis mockup does, and a zero as 0', () => {
    expect(formatStepTokens(0)).toBe('0')
    expect(formatStepTokens(660)).toBe('0.7K')
    expect(formatStepTokens(4100)).toBe('4.1K')
    expect(formatStepTokens(67_500)).toBe('67.5K')
  })

  it('writes the larger counts as the lists do', () => {
    expect(formatStepTokens(213_600)).toBe('214K')
  })
})
