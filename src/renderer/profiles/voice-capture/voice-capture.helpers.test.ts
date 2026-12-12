import { describe, expect, it } from 'vitest'
import { downsample, joinChunks, levelOf } from './voice-capture.helpers'

describe('downsample', () => {
  it('turns 48 kHz into 16 kHz by averaging each three samples', () => {
    const input = Float32Array.from([0, 0.3, 0.6, 1, 1, 1, -0.3, -0.6, -0.9])

    const out = downsample(input, 48_000, 16_000)

    expect(out).toHaveLength(3)
    expect(out[0]).toBeCloseTo(0.3)
    expect(out[1]).toBeCloseTo(1)
    expect(out[2]).toBeCloseTo(-0.6)
  })

  it('keeps one second of 44.1 kHz audio one second long at 16 kHz', () => {
    expect(downsample(new Float32Array(44_100), 44_100, 16_000)).toHaveLength(16_000)
  })

  it('returns the samples untouched when they are already 16 kHz', () => {
    const input = Float32Array.from([0.1, 0.2])

    expect(downsample(input, 16_000, 16_000)).toBe(input)
  })

  it('stretches audio recorded below 16 kHz by repeating samples', () => {
    expect(Array.from(downsample(Float32Array.from([0.5, -0.5]), 8_000, 16_000))).toEqual([
      0.5, 0.5, -0.5, -0.5
    ])
  })
})

describe('levelOf', () => {
  it('is 0 for silence and for no samples, and rises with the loudness, up to 1', () => {
    expect(levelOf(new Float32Array(100))).toBe(0)
    expect(levelOf(new Float32Array(0))).toBe(0)
    expect(levelOf(new Float32Array(100).fill(0.05))).toBeCloseTo(0.3)
    expect(levelOf(new Float32Array(100).fill(-0.9))).toBe(1)
  })
})

describe('joinChunks', () => {
  it('lays the chunks one after the other', () => {
    expect(
      Array.from(joinChunks([Float32Array.from([1, 2]), Float32Array.from([]), Float32Array.from([3])]))
    ).toEqual([1, 2, 3])
    expect(joinChunks([])).toHaveLength(0)
  })
})
