import { describe, expect, it } from 'vitest'
import type { StaticCheckFinding } from '../../static-findings'
import { buildPrompt } from './correct-text.prompt'

/** The part the prompts are built for. */
const INPUT = {
  text: 'Ayer fuistes al mercado.',
  documentUuid: 'doc',
  genero: 'narrativa-literaria'
} as const

/** One step-1 finding on that part. */
const FINDING: StaticCheckFinding = {
  id: 's1',
  rule: 'R',
  source: 'languagetool',
  category: 'gramatica',
  start: 5,
  end: 12,
  text: 'fuistes',
  replacements: ['fuiste'],
  message: 'Concordancia con «tú».'
}

describe('buildPrompt with static findings', () => {
  it('is byte-identical to the prompt without them when there are none', () => {
    const plain = buildPrompt(INPUT, 'perfil', null, 'preferencias')
    expect(buildPrompt(INPUT, 'perfil', null, 'preferencias', [])).toBe(plain)
    expect(buildPrompt(INPUT, 'perfil', null, 'preferencias', undefined)).toBe(plain)
    expect(plain).not.toContain('hallazgos')
  })

  it('lists each finding with id, rule, text, message, replacements and category, and no offsets', () => {
    const prompt = buildPrompt(INPUT, 'perfil', null, null, [FINDING])
    expect(prompt).toContain('<hallazgos-estaticos>')
    for (const part of ['"s1"', '"R"', '"fuistes"', 'Concordancia con «tú».', '"fuiste"', '"gramatica"']) {
      expect(prompt).toContain(part)
    }
    expect(prompt).not.toContain('"start"')
    expect(prompt.indexOf('<hallazgos-estaticos>')).toBeLessThan(prompt.indexOf('<texto-corregir>'))
    for (const field of ['covers', 'passThrough', 'discarded']) expect(prompt).toContain(field)
  })
})
