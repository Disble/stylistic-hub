import { describe, expect, it } from 'vitest'
import { normalizeWorkflowOutput } from '../../normalize'
import type { StylisticWorkflowInput } from '../../schemas'
import { buildPrompt } from '../correct-text.prompt'
import { buildPreferenceGuidedCorrectionPrompt } from '../preference-guided-correction.prompt'
import { PROFILE_AGENT_SKILL } from '../profile-agent.skill'
import { STYLISTIC_AGENT_INSTRUCTIONS } from '../stylistic-agent.prompt'
import {
  GENRE_RULES,
  NORM_REFERENCE,
  NORM_SECTIONS,
  SUGGESTION_TYPES_SECTION
} from './prompt-sections.constants'

/** A fiction part; each test gives it the text it needs. */
const fiction: StylisticWorkflowInput = { text: '', documentUuid: 'doc-1', genero: 'narrativa-literaria' }

/** The examples the model imitates; each is one JSON line of the section. */
const examples = SUGGESTION_TYPES_SECTION.split('\n')
  .filter((line) => line.startsWith('{ "type"'))
  .map(
    (line) =>
      JSON.parse(line) as {
        justification: string
        severity: string
        context: string
        category: string
        kind: string
      }
  )

describe('prompt sections', () => {
  it('never teaches a norm the RAE does not state', () => {
    // An immediate or logically linked posterior gerund is admissible (DPD «gerundio» 5): not high.
    expect(examples.find((e) => e.context.includes('jugando'))?.severity).not.toBe('high')
    expect(SUGGESTION_TYPES_SECTION).not.toMatch(/Sigla editorial que debe destacarse/)
  })

  it('has every example declare its case, with the labels that case allows', () => {
    for (const example of examples) {
      expect(['error', 'mejora', 'variante']).toContain(example.kind)
      const [stored] = normalizeWorkflowOutput({
        suggestions: [example],
        cleanPatterns: [],
        conventions: []
      }).suggestions
      expect([stored?.category, stored?.severity]).toEqual([example.category, example.severity])
    }
    expect(STYLISTIC_AGENT_INSTRUCTIONS).toContain('Declara ese caso en `kind`')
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

  it("quotes the DPD's dialogue examples whole and keeps their italics", () => {
    const prompt = buildPrompt({ ...fiction, text: '—Me voy ya —dijo.' })

    for (const example of [
      '«*—Está bien —dijo Carlos—; lo haré, pero que sea la última vez que me lo pides*»',
      '«*—Me voy ya. —Se puso en pie con gesto decidido—. No hace falta que me acompañe. Conozco el camino*»',
      '«*—Solo nos queda esto —le enseñó unos pocos billetes— para el resto del viaje*»',
      '«*—Anoche estuve en una fiesta —me confesó, y añadió—: Conocí a personas muy interesantes*»'
    ]) {
      expect(prompt).toContain(example)
    }
  })

  it("gives every genre the DPD's semicolon and colon norm, quoted with its italics", () => {
    for (const genero of [
      'narrativa-literaria',
      'ensayo-academico',
      'periodismo-cultural',
      'general'
    ] as const) {
      const prompt = buildPrompt({ ...fiction, genero, text: 'Llegó tarde, nadie lo esperaba.' })

      for (const quote of [
        '<puntuacion-punto-y-coma-dos-puntos>',
        'el sintagma (*Habló muy claro; demasiado*)',
        'La elección de uno u otro signo depende de la vinculación semántica que quien escribe considera',
        'En la mayoría de estos casos los dos puntos son sustituibles por la coma.',
        'Debe evitarse el uso repetido de los dos puntos en un mismo enunciado: *⊗ Se requieren'
      ]) {
        expect(prompt).toContain(quote)
      }
    }
  })

  it('teaches that a comma between juxtaposed clauses is correct Spanish, not a comma splice', () => {
    const prompt = buildPrompt({ ...fiction, text: 'Llegó tarde, nadie lo esperaba.' })

    expect(prompt).toContain('en la escritura se separan con comas (o, a veces, con punto y coma)')
    expect(prompt).toContain('*Átate los cordones, te vas a caer*')
    // "Coma de empalme" is the English "comma splice"; as a category it made the model report it.
    for (const instructions of [prompt, STYLISTIC_AGENT_INSTRUCTIONS, PROFILE_AGENT_SKILL]) {
      expect(instructions).not.toMatch(/coma de empalme/i)
    }
  })

  it('leaves the semicolon and colon norm out of a part without a period, comma, semicolon or colon', () => {
    expect(buildPrompt({ ...fiction, genero: 'general', text: '¿Quién llama?' })).not.toContain(
      '<puntuacion-punto-y-coma-dos-puntos>'
    )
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

  it('opens every norm with the same line telling the model the norm is its reference', () => {
    expect(NORM_REFERENCE).toBe('Es tu referencia: no corrijas nada que la cumpla.')
    for (const norm of NORM_SECTIONS)
      expect(norm.text.split('\n')[1]).toMatch(new RegExp(`. ${NORM_REFERENCE}$`))
  })

  it('quotes only the GTG on the noun complement for prepositions', () => {
    const prompt = buildPrompt({
      ...fiction,
      genero: 'general',
      text: '¿Puedo hacerle una pregunta de don Nandru?'
    })

    expect(prompt).toContain('GTG, «complemento del nombre»:\n> Los complementos del nombre pueden ser')
    expect(prompt).toContain(
      'como en *una hoja de papel*, *la casa del maestro*, *el libro de poemas*, etc.\n</preposiciones>'
    )
  })

  it('leaves the preposition norm out of a part without a preposition', () => {
    expect(buildPrompt({ ...fiction, genero: 'general', text: '¿Quién llama?' })).not.toContain(
      '<preposiciones>'
    )
  })

  it('keeps the dialogue rules out of the other genres', () => {
    expect(buildPrompt({ ...fiction, genero: 'ensayo-academico', text: '—Cita —dijo.' })).not.toContain(
      '<puntuacion-dialogo>'
    )
  })
})
