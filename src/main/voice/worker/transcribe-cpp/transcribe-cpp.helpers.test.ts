import { describe, expect, it } from 'vitest'
import { keepSegments } from './transcribe-cpp.helpers'

/** Ten samples whose value is their position. */
const SAMPLES = Float32Array.from({ length: 10 }, (_, i) => i)

describe('keepSegments', () => {
  it('joins the spoken segments in order, with their first and last samples', () => {
    const kept = keepSegments(SAMPLES, [
      { startSample: 0, endSample: 2 },
      { startSample: 7, endSample: 10 }
    ])

    expect([...kept]).toEqual([0, 1, 7, 8, 9])
  })

  it('keeps nothing when no speech was found', () => {
    expect(keepSegments(SAMPLES, [])).toHaveLength(0)
  })
})
