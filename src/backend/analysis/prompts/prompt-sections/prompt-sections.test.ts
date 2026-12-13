import { describe, expect, it } from 'vitest'
import { GENRE_RULES, SUGGESTION_TYPES_SECTION } from './prompt-sections.constants'

/** The examples the model imitates; each is one JSON line of the section. */
const examples = SUGGESTION_TYPES_SECTION.split('\n')
  .filter((line) => line.startsWith('{ "type"'))
  .map((line) => JSON.parse(line) as { justification: string; severity: string; context: string })

describe('prompt sections', () => {
  it('never teaches a norm the RAE does not state', () => {
    // An immediate or logically linked posterior gerund is admissible (DPD «gerundio» 5): not high.
    expect(examples.find((e) => e.context.includes('jugando'))?.severity).not.toBe('high')
    expect(SUGGESTION_TYPES_SECTION).not.toMatch(/Sigla editorial que debe destacarse/)
  })

  it('carries examples free of uncorrected spelling errors', () => {
    expect(examples.length).toBeGreaterThan(0)
    for (const word of ['envolvio', 'Simil', ' mas ']) expect(SUGGESTION_TYPES_SECTION).not.toContain(word)
  })

  it("gives literary fiction the DPD's rule for the closing dialogue dash", () => {
    const rules = GENRE_RULES['narrativa-literaria']

    expect(rules).toContain('<puntuacion-dialogo>')
    expect(rules).toContain('—Me voy ya. —Se puso en pie con gesto decidido—. No hace falta que me acompañe')
    expect(rules).not.toContain('varias oraciones')
  })
})
