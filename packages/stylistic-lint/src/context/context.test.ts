import { describe, expect, it } from 'vitest'
import { tokenize } from '../tokenize/index.js'
import { createContextLayer } from './context.js'
import type { ContextRule } from './context.types.js'

/** The context layer with every rule. */
const context = createContextLayer()
/** Context findings in `text`. */
const lint = (text: string) => context(text, tokenize(text))
/** The rule ids found in `text`, in order. */
const rules = (text: string) => lint(text).map((f) => f.rule)

/** Each rule: texts it must flag (with the fix) and texts it must leave alone. */
describe('context rules', () => {
  it('ES_HABER_A_VER', () => {
    expect(lint('Haber si vienes.')[0]).toMatchObject({
      rule: 'ES_HABER_A_VER',
      text: 'Haber',
      replacement: 'A ver'
    })
    expect(lint('Vamos haber si llega.')[0]).toMatchObject({ text: 'haber', replacement: 'a ver' })
    expect(lint('Vamos a haber si llega.')[0]).toMatchObject({ text: 'haber', replacement: 'ver' })
    expect(lint('Bueno, haber si llega.')[0]).toMatchObject({ replacement: 'a ver' })
    expect(rules('Puede haber si acaso dos.')).toEqual([])
    expect(rules('Va a haber si llueve.')).toEqual([])
    expect(rules('Debe haber sido él.')).toEqual([])
  })

  it('ES_HECHO_AUX', () => {
    expect(lint('Ya lo he echo.')[0]).toMatchObject({ rule: 'ES_HECHO_AUX', replacement: 'hecho' })
    expect(lint('¿Qué habrías echo tú?')[0]).toMatchObject({ replacement: 'hecho' })
    expect(rules('Te echo de menos.')).toEqual([])
    expect(rules('Lo he echado.')).toEqual([])
  })

  it('ES_POR_AHI', () => {
    expect(lint('Anda por hay.')[0]).toMatchObject({ rule: 'ES_POR_AHI', text: 'hay', replacement: 'ahí' })
    expect(rules('Por eso hay que irse.')).toEqual([])
    expect(rules('No hay por qué.')).toEqual([])
    // «por hay que…» is a broken «porque hay que…», not «por ahí»: left to the model.
    expect(rules('No fue por hay que trabajar.')).toEqual([])
  })

  it('ES_INTERROGATIVE_ACCENT', () => {
    expect(lint('¿Que haces?')[0]).toMatchObject({ rule: 'ES_INTERROGATIVE_ACCENT', suggestions: ['Qué'] })
    expect(lint('Dime, ¿donde estás?')[0]).toMatchObject({ suggestions: ['dónde'] })
    expect(lint('¿Por que no vienes?')[0]).toMatchObject({ text: 'que', suggestions: ['qué'] })
    expect(lint('¿Porque no vienes?')[0]).toMatchObject({ text: 'Porque', suggestions: ['Por qué'] })
    expect(lint('¿Que haces?')[0]?.replacement).toBeUndefined()
    expect(rules('Dijo que donde quieras.')).toEqual([])
    expect(rules('¿Qué haces?')).toEqual([])
  })

  it('ES_DEQUEISMO', () => {
    expect(lint('Pienso de que tienes razón.')[0]).toMatchObject({
      rule: 'ES_DEQUEISMO',
      text: 'de que',
      replacement: 'que'
    })
    expect(lint('Me dijo de que vendría.')[0]).toMatchObject({ text: 'de que' })
    expect(rules('Me alegro de que vengas.')).toEqual([])
    expect(rules('Se aseguró de que nadie lo viera.')).toEqual([])
    expect(rules('Me acuerdo de que llovía.')).toEqual([])
  })

  it('ES_QUEISMO_DARSE_CUENTA and ES_QUEISMO_A_PESAR', () => {
    expect(lint('Se dio cuenta que era tarde.')[0]).toMatchObject({
      rule: 'ES_QUEISMO_DARSE_CUENTA',
      text: 'que',
      replacement: 'de que'
    })
    expect(lint('A pesar que llovía, salió.')[0]).toMatchObject({
      rule: 'ES_QUEISMO_A_PESAR',
      replacement: 'de que'
    })
    expect(rules('Se dio cuenta de que era tarde.')).toEqual([])
    expect(rules('La cuenta que pagué.')).toEqual([])
  })

  it('ES_QUEISMO_SEGURO and ES_QUEISMO_ACORDARSE are comments', () => {
    expect(lint('Estoy seguro que vendrá.')[0]).toMatchObject({
      rule: 'ES_QUEISMO_SEGURO',
      suggestions: ['de que']
    })
    expect(lint('Me acuerdo que llovía.')[0]).toMatchObject({
      rule: 'ES_QUEISMO_ACORDARSE',
      suggestions: ['de que']
    })
    expect(lint('Estoy seguro que vendrá.')[0]?.replacement).toBeUndefined()
    expect(rules('Se acordó que se pagaría.')).toEqual([])
    expect(rules('Estoy seguro de que vendrá.')).toEqual([])
  })

  it('ES_JAMAS', () => {
    expect(lint('Jamas lo dije.')[0]).toMatchObject({ rule: 'ES_JAMAS', replacement: 'Jamás' })
    expect(rules('Jamás lo dije.')).toEqual([])
  })

  it('needs words separated by spaces only', () => {
    expect(rules('Pienso, de que hablas.')).toEqual([])
    expect(rules('Lo he\necho.')).toEqual([])
  })

  it('gives offsets that slice back to the flagged text', () => {
    const text = 'Uf. Vamos haber si mañana, ¿que dices? Pienso de que sí.'
    for (const f of lint(text)) expect(text.slice(f.start, f.end)).toBe(f.text)
  })
})

describe('createContextLayer', () => {
  /** A rule that flags every word equal to `word`, spanning `length` words. */
  const flag = (id: string, word: string, length: number, ref?: string): ContextRule => ({
    id,
    category: 'gramatica',
    severity: 'low',
    ...(ref !== undefined ? { ref } : {}),
    check({ tokens, i }) {
      const token = tokens[i]!
      if (token.norm !== word) return null
      return { start: token.start, end: tokens[i + length - 1]!.end, message: id }
    }
  })

  it('keeps the earlier rule when two hits overlap, and gives no ref to a rule without one', () => {
    const text = 'uno dos tres'
    const layer = createContextLayer([flag('FIRST', 'uno', 2, 'dpd:uno'), flag('SECOND', 'dos', 2)])
    const findings = layer(text, tokenize(text))
    expect(findings).toEqual([expect.objectContaining({ rule: 'FIRST', text: 'uno dos', ref: 'dpd:uno' })])
    const alone = createContextLayer([flag('SECOND', 'dos', 1)])(text, tokenize(text))
    expect(alone).toHaveLength(1)
    expect(alone[0]).not.toHaveProperty('ref')
  })
})
