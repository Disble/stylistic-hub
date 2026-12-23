import { describe, expect, it } from 'vitest'
import { stepsOf } from '../../metrics/analysis-view'
import { partsOf } from '../recorded-parts'
import { recordedDetail } from '../recorded-parts/recorded-parts.fixtures'
import {
  blocksFor,
  contextOf,
  costLine,
  producedHeading,
  stepOf,
  tokensLine
} from './suggestion-page.helpers'

describe('contextOf', () => {
  it('marks the suggestion inside the sentence it was made in, with what comes before and after', () => {
    const [first] = partsOf(recordedDetail())

    expect(contextOf(first!.suggestions[0]!).map((segment) => segment.kind)).toEqual([
      'text',
      'suggestion',
      'text'
    ])
    expect(contextOf(first!.suggestions[1]!).map((segment) => segment.kind)).toEqual(['suggestion', 'text'])
  })

  it('gives the suggestion alone when its context does not hold its anchor', () => {
    const [first] = partsOf(recordedDetail())
    const lost = { ...first!.suggestions[0]!, context: 'Another sentence.' }

    expect(contextOf(lost).map((segment) => segment.kind)).toEqual(['suggestion'])
  })

  it('leaves out a text that would be empty', () => {
    const [, second] = partsOf(recordedDetail())
    const whole = { ...second!.suggestions[0]!, context: second!.suggestions[0]!.anchor }

    expect(contextOf(whole).map((segment) => segment.kind)).toEqual(['suggestion'])
  })
})

describe('producedHeading', () => {
  it('numbers the step among the five, and keeps the key of one it does not know', () => {
    expect(producedHeading('save').title).toBe('Produced by step 5, Save')
    expect(producedHeading('elsewhere').title).toBe('Produced by step 0, elsewhere')
  })
})

describe('the figures of a step', () => {
  it('counts the cache as input and reads a cost the record lacks as none', () => {
    const detail = recordedDetail()
    const [first] = partsOf(detail)
    const steps = stepsOf(detail)
    const step = stepOf(steps, first!, first!.suggestions[0]!)!

    expect(tokensLine(step)).toBe('9.8K in · 2.1K out')
    expect(costLine(step)).toBe('$0.09')
    expect(costLine({ ...step, cost: null })).toBeUndefined()
  })

  it('finds no step for a suggestion the record does not tie to one', () => {
    const detail = recordedDetail()
    const [first] = partsOf(detail)

    expect(stepOf(stepsOf(detail), first!, { ...first!.suggestions[0]!, spanId: null })).toBeUndefined()
  })
})

describe('blocksFor', () => {
  it('names the prompt by its version when the step has one, and keeps the title when it has none', () => {
    const detail = recordedDetail()
    const [first] = partsOf(detail)
    const steps = stepsOf(detail)
    const step = stepOf(steps, first!, first!.suggestions[0]!)!

    expect(blocksFor(step, steps, 'input').map((block) => block.title)).toEqual([
      'Prompt · correction · a1b2c3d',
      'Quick checks findings',
      'Text of the part'
    ])
    step.span.promptVersion = null
    expect(blocksFor(step, steps, 'input')[0]!.title).toBe('System prompt')
  })
})
