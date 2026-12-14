import { describe, expect, it } from 'vitest'
import type { StylisticWorkflowInput } from '../../schemas'
import { buildPrompt } from '../correct-text.prompt'
import { buildPreferenceGuidedCorrectionPrompt } from '../preference-guided-correction.prompt'
import { GENRE_RULES, SUGGESTION_TYPES_SECTION } from './prompt-sections.constants'

/** A fiction part; each test gives it the text it needs. */
const fiction: StylisticWorkflowInput = { text: '', documentUuid: 'doc-1', genero: 'narrativa-literaria' }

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
    const prompt = buildPrompt({ ...fiction, text: '—Me voy ya —dijo.' })

    expect(prompt).toContain('<puntuacion-dialogo>')
    expect(prompt).toContain('—Me voy ya. —Se puso en pie con gesto decidido—. No hace falta que me acompañe')
    expect(prompt).not.toContain('varias oraciones')
    expect(GENRE_RULES['narrativa-literaria']).toContain('<criterios-genero>')
  })

  it('teaches that an aside inserted mid-statement starts lowercase, speech verb or not (DPD «raya» 2.3e)', () => {
    const prompt = buildPrompt({ ...fiction, text: '—Está bien —agitó sus manos—, me voy.' })

    expect(prompt).toContain('—Solo nos queda esto —le enseñó unos pocos billetes— para el resto del viaje')
  })

  it('sends the dialogue rules only to a part that has a dialogue dash', () => {
    expect(buildPrompt({ ...fiction, text: 'Nadie habló aquella noche.' })).not.toContain(
      '<puntuacion-dialogo>'
    )
    expect(
      buildPreferenceGuidedCorrectionPrompt(
        { ...fiction, text: '―Ya voy ―dijo.' },
        null,
        'Usa comillas angulares.'
      )
    ).toContain('<puntuacion-dialogo>')
  })

  it('keeps the dialogue rules out of the other genres', () => {
    expect(buildPrompt({ ...fiction, genero: 'ensayo-academico', text: '—Cita —dijo.' })).not.toContain(
      '<puntuacion-dialogo>'
    )
  })
})
