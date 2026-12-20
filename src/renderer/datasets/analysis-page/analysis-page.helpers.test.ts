import { describe, expect, it } from 'vitest'
import { partsOf } from '../recorded-parts'
import { recordedDetail } from '../recorded-parts/recorded-parts.fixtures'
import { decidedLine, sizeOf, unplacedLine } from './analysis-page.helpers'

describe('sizeOf', () => {
  it('rounds a long text to the hundred and gives a short one exactly', () => {
    const [first] = partsOf(recordedDetail())

    first!.text = 'x'.repeat(5_849)
    expect(sizeOf(first!)).toBe('about 5,800 characters')
    first!.text = 'x'.repeat(99)
    expect(sizeOf(first!)).toBe('99 characters')
  })
})

describe('decidedLine', () => {
  it('counts what the author accepted, rejected and left undecided', () => {
    const [first, second] = partsOf(recordedDetail())

    expect(decidedLine(first!)).toBe('1 accepted · 1 rejected · 0 undecided')
    expect(decidedLine(second!)).toBe('0 accepted · 0 rejected · 1 undecided')
  })
})

describe('unplacedLine', () => {
  it('says one suggestion or several', () => {
    expect(unplacedLine(1)).toBe('1 suggestion could not be found in the recorded text.')
    expect(unplacedLine(3)).toBe('3 suggestions could not be found in the recorded text.')
  })
})
