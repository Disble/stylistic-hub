import { describe, expect, it } from 'vitest'
import { countInstructions, instructionsLabel } from './instructions'

describe('instructions', () => {
  it('counts the lines that say something', () => {
    expect(countInstructions('Be brief\n\n  \nNo adverbs')).toBe(2)
  })

  it('says none, one or how many in words', () => {
    expect([0, 1, 3].map(instructionsLabel)).toEqual([
      'No instructions yet',
      '1 instruction',
      '3 instructions'
    ])
  })
})
