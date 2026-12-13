import { describe, expect, it } from 'vitest'
import { loadSpanishDictionary } from '../dictionary/index.js'
import { createLinter } from './linter.js'

/** One dictionary for every test in this file (loading it takes about 0.7 s). */
const engine = loadSpanishDictionary()

describe('createLinter', () => {
  const linter = createLinter({ engine })

  it('runs every layer and sorts by position', () => {
    const text = 'Vamos haber si despues el el silencio fue un silencioso castigo.'
    const findings = linter.lint(text)
    expect(findings.map((f) => f.rule)).toEqual([
      'ES_HABER_A_VER',
      'SPELL_UNKNOWN',
      'STYLE_DUPLICATE',
      'STYLE_ECHO'
    ])
    for (const f of findings) expect(text.slice(f.start, f.end)).toBe(f.text)
  })

  it('never returns two findings that share a character, lexical first', () => {
    const findings = createLinter({ engine }).lint('Hablaba de la tormentaa y de la tormentaa.')
    expect(findings.map((f) => f.rule)).toEqual(['SPELL_UNKNOWN', 'SPELL_UNKNOWN'])
    for (let k = 1; k < findings.length; k += 1)
      expect(findings[k]!.start).toBeGreaterThanOrEqual(findings[k - 1]!.end)
  })

  it('runs only the layers asked for', () => {
    const text = 'Despues el el perro.'
    expect(
      createLinter({ engine, layers: ['style'] })
        .lint(text)
        .map((f) => f.layer)
    ).toEqual(['style'])
    expect(
      createLinter({ engine, layers: ['lexical', 'context'] })
        .lint(text)
        .map((f) => f.layer)
    ).toEqual(['lexical'])
  })

  it('is deterministic', () => {
    const text = 'Pienso de que el el camino y los caminos, despues, jamas.'
    expect(linter.lint(text)).toEqual(linter.lint(text))
  })

  it('returns nothing for clean text and for empty text', () => {
    expect(linter.lint('')).toEqual([])
    expect(linter.lint('El viejo pescador salió de su casa al amanecer.')).toEqual([])
  })
})
