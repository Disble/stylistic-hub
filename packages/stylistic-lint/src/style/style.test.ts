import { describe, expect, it } from 'vitest'
import { tokenize } from '../tokenize/index.js'
import { createStyleLayer } from './style.js'
import type { StyleOptions } from './style.types.js'

/** Style findings in `text` with `options`. */
const lint = (text: string, options?: StyleOptions) => createStyleLayer(options)(text, tokenize(text))
/** Style findings of one `rule` in `text`. */
const byRule = (text: string, rule: string, options?: StyleOptions) =>
  lint(text, options).filter((f) => f.rule === rule)

describe('echoes', () => {
  it('reports a repeated stem within the window, pointing at the earlier word', () => {
    const text = 'El silencio de la casa era un silencioso castigo.'
    const [echo] = byRule(text, 'STYLE_ECHO')
    expect(echo).toMatchObject({ text: 'silencioso', severity: 'low', category: 'estilo' })
    expect(text.slice(echo!.related!.start, echo!.related!.end)).toBe('silencio')
  })

  it('ignores function words, short words and the never-mark list', () => {
    expect(byRule('Aquella tarde y aquella noche.', 'STYLE_ECHO')).toEqual([])
    expect(byRule('La sal y la sal.', 'STYLE_ECHO')).toEqual([])
    expect(byRule('El faro miraba; el faro esperaba.', 'STYLE_ECHO', { neverMark: ['Faro'] })).toEqual([])
  })

  it('does not count a name, a word capitalised mid-sentence anywhere in the text, as an echo', () => {
    expect(byRule('Mateo sonrió. Luego Mateo se fue con Mateo.', 'STYLE_ECHO')).toEqual([])
    expect(byRule('El silencio pesaba. Un silencio largo.', 'STYLE_ECHO')).toHaveLength(1)
  })

  it('does not cross paragraphs or go beyond the window', () => {
    expect(byRule('Miraba el puerto.\nMiraba el mar.', 'STYLE_ECHO')).toEqual([])
    const far = `camino ${'piedra lluvia tierra cielo nube árbol río monte valle '.repeat(4)}caminos`
    expect(byRule(far, 'STYLE_ECHO', { echoWindow: 10 }).map((f) => f.text)).not.toContain('caminos')
  })
})

describe('adjacent duplicates', () => {
  it('are not reported: STYLE_DUPLICATE is retired, since «¿Que qué?» is a legitimate repetition', () => {
    expect(byRule('Vi el el perro.', 'STYLE_DUPLICATE')).toEqual([])
    expect(byRule('—¿Que qué?', 'STYLE_DUPLICATE')).toEqual([])
  })
})

describe('cacophonies', () => {
  it('reports two -mente adverbs close together in one sentence', () => {
    expect(byRule('Lo dijo rápidamente y lentamente.', 'STYLE_CACOPHONY')[0]).toMatchObject({
      text: 'lentamente'
    })
  })

  it('does not take verbs ending in -mente for adverbs', () => {
    expect(byRule('Que lo lamente y lo alimente.', 'STYLE_CACOPHONY')).toEqual([])
    expect(byRule('Espero que lo lamente rápidamente.', 'STYLE_CACOPHONY')).toEqual([])
  })

  it('does not take adjectives and nouns ending in -mente for adverbs', () => {
    expect(byRule('Un hombre demente y vehemente, de mente clara.', 'STYLE_CACOPHONY')).toEqual([])
  })

  it('reports -ción nouns close together, not across sentences', () => {
    expect(byRule('La creación de la nación.', 'STYLE_CACOPHONY')[0]).toMatchObject({ text: 'nación' })
    expect(byRule('Vino la canción. Luego la nación.', 'STYLE_CACOPHONY')).toEqual([])
  })
})

describe('clichés', () => {
  it('reports a worn-out phrase of the measured list, with its exact text', () => {
    const text = 'Lucía tragó saliva y abrió la puerta.'
    const [cliche] = byRule(text, 'STYLE_CLICHE')
    expect(cliche).toMatchObject({ text: 'tragó saliva', severity: 'low', category: 'estilo' })
    expect(text.slice(cliche!.start, cliche!.end)).toBe('tragó saliva')
  })

  it('matches any listed form, any case, with or without accents, and an optional word', () => {
    expect(byRule('Tragando saliva, aceptó.', 'STYLE_CLICHE').map((f) => f.text)).toEqual(['Tragando saliva'])
    expect(byRule('Sintió un sudor frio.', 'STYLE_CLICHE').map((f) => f.text)).toEqual(['un sudor frio'])
    expect(byRule('Un escalofrío recorrió su cuerpo.', 'STYLE_CLICHE').map((f) => f.text)).toEqual([
      'Un escalofrío recorrió'
    ])
    expect(byRule('Un escalofrío le recorrió la espalda.', 'STYLE_CLICHE').map((f) => f.text)).toEqual([
      'Un escalofrío le recorrió'
    ])
  })

  it('needs whole words, and ignores phrases outside the list', () => {
    expect(byRule('Bebió saliva.', 'STYLE_CLICHE')).toEqual([])
    expect(byRule('Retragó saliva.', 'STYLE_CLICHE')).toEqual([])
    expect(byRule('Ya te lo dije.', 'STYLE_CLICHE')).toEqual([])
  })
})
