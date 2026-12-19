import { describe, expect, it } from 'vitest'
import { barOf, ticksOf } from './analysis-timeline.helpers'

describe('ticksOf', () => {
  it('marks the start, each quarter and the end, in seconds', () => {
    expect(ticksOf(136_000)).toEqual(['0 s', '34 s', '68 s', '102 s', '136 s'])
  })

  it('marks a short analysis in the same way', () => {
    expect(ticksOf(0)).toEqual(['0 s', '0 s', '0 s', '0 s', '0 s'])
  })
})

describe('barOf', () => {
  it('places a bar by its start and duration as a share of the analysis', () => {
    expect(barOf(19_000, 43_000, 136_000)).toEqual({ left: '13.97%', width: '31.62%' })
  })

  it('fills the track for an analysis that took no time', () => {
    expect(barOf(0, 0, 0)).toEqual({ left: '0%', width: '100%' })
  })
})
