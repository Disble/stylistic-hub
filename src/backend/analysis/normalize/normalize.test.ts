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

  it('keeps the case each suggestion declared beside the suggestions, by position', () => {
    const output = normalizeWorkflowOutput({
      suggestions: [{ ...suggestion, kind: 'error' }, suggestion],
      cleanPatterns: [],
      conventions: []
    })
    expect(output.suggestions).toEqual([suggestion, suggestion])
    expect(output.cases).toEqual(['error', null])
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

describe('normalizeWorkflowOutput with the case the model declares', () => {
  const normalized = (extra: Record<string, unknown>) =>
    normalizeWorkflowOutput({
      suggestions: [{ ...suggestion, ...extra }],
      cleanPatterns: [],
      conventions: []
    }).suggestions[0]

  it('never publishes an improvement to correct text as a grammar or spelling error', () => {
    // The false positive that started this: «una pregunta de don Nandru», justified by the reader, shown as grammar.
    expect(normalized({ kind: 'mejora', category: 'gramatica', severity: 'medium' })).toEqual({
      ...suggestion,
      category: 'estilo',
      severity: 'medium'
    })
    expect(normalized({ kind: 'mejora', category: 'ortografia', severity: 'low' })).toMatchObject({
      category: 'estilo',
      severity: 'low'
    })
  })

  it('caps an improvement at medium, the level the prompt gives to recommended improvements', () => {
    expect(normalized({ kind: 'mejora', category: 'puntuacion', severity: 'high' })).toMatchObject({
      category: 'puntuacion',
      severity: 'medium'
    })
  })

  it('makes a valid variant low, as only its inconsistency in the document is worth a note', () => {
    expect(normalized({ kind: 'variante', category: 'tipografia', severity: 'medium' })).toMatchObject({
      category: 'tipografia',
      severity: 'low'
    })
  })

  it('keeps an error as the model gave it, and never stores the case', () => {
    expect(normalized({ kind: 'error' })).toEqual(suggestion)
  })
})
