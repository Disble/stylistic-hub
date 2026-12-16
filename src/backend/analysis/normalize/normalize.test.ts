import { describe, expect, it } from 'vitest'
import { normalizeWorkflowOutput } from './normalize'

/** A model suggestion that fixes one flagged word. */
const suggestion = {
  type: 'track-change',
  context: 'Ayer fuistes al mercado.',
  anchor: 'fuistes',
  suggestedText: 'fuiste',
  justification: 'j',
  category: 'gramatica',
  severity: 'high'
}

describe('normalizeWorkflowOutput with findings', () => {
  it('accepts an output without the finding fields, as stored before they existed', () => {
    expect(
      normalizeWorkflowOutput({ suggestions: [suggestion], cleanPatterns: [], conventions: [] })
    ).toEqual({
      suggestions: [suggestion],
      cleanPatterns: [],
      conventions: []
    })
  })

  it('keeps passThrough and discarded, and drops covers from the suggestion', () => {
    const output = normalizeWorkflowOutput({
      suggestions: [{ ...suggestion, covers: ['s1', 's2'] }],
      cleanPatterns: [],
      conventions: [],
      passThrough: ['s3'],
      discarded: [{ id: 's4', reason: 'Es una variante válida.' }]
    })
    expect(output.suggestions).toEqual([suggestion])
    expect(output.passThrough).toEqual(['s3'])
    expect(output.discarded).toEqual([{ id: 's4', reason: 'Es una variante válida.' }])
  })

  it('refuses a discard without a reason', () => {
    expect(() =>
      normalizeWorkflowOutput({
        suggestions: [],
        cleanPatterns: [],
        conventions: [],
        discarded: [{ id: 's1' }]
      })
    ).toThrow()
  })
})
