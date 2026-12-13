import { describe, expect, it } from 'vitest'
import { loadSpanishDictionary } from '../dictionary/index.js'
import { tokenize } from '../tokenize/index.js'
import { createLexicalLayer } from './lexical.js'
import { accentOnlyCandidate, fold, isAllCaps, isCapitalized } from './lexical.helpers.js'
import type { LexicalOptions } from './lexical.types.js'

/** One dictionary for every test in this file (loading it takes about 0.7 s). */
const engine = loadSpanishDictionary()
/** Lexical findings in `text` with `options`. */
const lint = (text: string, options?: LexicalOptions) => createLexicalLayer(engine, options)(tokenize(text))

describe('lexical layer', () => {
  it('accepts clitics, conjugations, adverbs and capitals that RLA-ES 2.9 knows', () => {
    const text =
      'Dámelo, díselo, diciéndoselo, traérmelo, hazlo, condujeron, satisficiera, hubiésemos, rápidamente, Árbol, ÁRBOL, chévere, ahorita, Wikipedia.'
    expect(lint(text)).toEqual([])
  })

  it('offers a replacement only when one candidate differs by accents alone', () => {
    const [despues] = lint('despues')
    expect(despues).toMatchObject({ rule: 'SPELL_UNKNOWN', severity: 'high', replacement: 'después' })
    const [murcielago] = lint('murcielago')
    expect(murcielago?.replacement).toBe('murciélago')
  })

  it('gives suggestions but no replacement when the fix is not certain', () => {
    const [finding] = lint('nadien')
    expect(finding).toMatchObject({ rule: 'SPELL_UNKNOWN', severity: 'medium' })
    expect(finding?.replacement).toBeUndefined()
  })

  it('reports offsets that slice back to the word', () => {
    const text = 'Era un dia exhuberante.'
    for (const f of lint(text)) expect(text.slice(f.start, f.end)).toBe(f.text)
    expect(lint(text).map((f) => f.text)).toEqual(['dia', 'exhuberante'])
  })

  it('treats unknown capitalized words inside a sentence as names', () => {
    const [name] = lint('Ayer vino Kirito.')
    expect(name).toMatchObject({ rule: 'SPELL_UNKNOWN_NAME', severity: 'low', text: 'Kirito' })
    expect(lint('Ayer vino Kirito.', { names: 'skip' })).toEqual([])
  })

  it('checks a capitalized word that starts a sentence as an ordinary word', () => {
    expect(lint('Tambien vino.')[0]).toMatchObject({ rule: 'SPELL_UNKNOWN', replacement: 'También' })
  })

  it('skips short unknown acronyms', () => {
    expect(lint('La XYZ firmó.')).toEqual([])
    expect(lint('La XYZ firmó.', { maxAcronymLength: 2 })).toHaveLength(1)
  })

  it('accepts the writer’s words in any case', () => {
    expect(lint('Kirito y KIRITO.', { userWords: ['kirito'] })).toEqual([])
  })

  it('does not know these valid forms: gaps of RLA-ES 2.9 (proposal L2)', () => {
    // If a dictionary update adds them, this test fails: move them out of the list.
    expect(lint('cómpraselo vámonos pónganselo cafecito').map((f) => f.text)).toEqual([
      'cómpraselo',
      'vámonos',
      'pónganselo',
      'cafecito'
    ])
  })
})

describe('lexical helpers', () => {
  it('folds case and diacritics', () => {
    expect(fold('Pingüino ÑANDÚ')).toBe('pinguino nandu')
  })

  it('picks the single accent-only candidate', () => {
    expect(accentOnlyCandidate('despues', ['despees', 'después'])).toBe('después')
    expect(accentOnlyCandidate('esta', ['está', 'ésta'])).toBeUndefined()
    expect(accentOnlyCandidate('nadien', ['naden', 'nadie'])).toBeUndefined()
  })

  it('tells capitalized from all-caps words', () => {
    expect(isAllCaps('ONU')).toBe(true)
    expect(isAllCaps('A')).toBe(false)
    expect(isCapitalized('Kirito')).toBe(true)
    expect(isCapitalized('ONU')).toBe(false)
    expect(isCapitalized('kirito')).toBe(false)
  })
})
