import { describe, expect, it } from 'vitest'
import { loadSpanishDictionary } from '../dictionary/index.js'
import { tokenize } from '../tokenize/index.js'
import { createStyleLayer } from './style.js'
import type { StyleOptions } from './style.types.js'

/** One dictionary for every test in this file (loading it takes about 0.7 s). */
const engine = loadSpanishDictionary()
/** Style findings in `text` with `options`. */
const lint = (text: string, options?: StyleOptions) => createStyleLayer(engine, options)(text, tokenize(text))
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

  it('does not cross paragraphs or go beyond the window', () => {
    expect(byRule('Miraba el puerto.\nMiraba el mar.', 'STYLE_ECHO')).toEqual([])
    const far = `camino ${'piedra lluvia tierra cielo nube árbol río monte valle '.repeat(4)}caminos`
    expect(byRule(far, 'STYLE_ECHO', { echoWindow: 10 }).map((f) => f.text)).not.toContain('caminos')
  })
})

describe('adjacent duplicates', () => {
  it('replaces the pair with one word', () => {
    expect(byRule('Vi el el perro.', 'STYLE_DUPLICATE')[0]).toMatchObject({
      text: 'el el',
      replacement: 'el',
      severity: 'high'
    })
  })

  it('leaves alone duplicates with punctuation between them', () => {
    expect(byRule('No, no lo sé.', 'STYLE_DUPLICATE')).toEqual([])
    expect(byRule('Muy, muy lejos.', 'STYLE_DUPLICATE')).toEqual([])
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
  })

  it('reports -ción nouns close together, not across sentences', () => {
    expect(byRule('La creación de la nación.', 'STYLE_CACOPHONY')[0]).toMatchObject({ text: 'nación' })
    expect(byRule('Vino la canción. Luego la nación.', 'STYLE_CACOPHONY')).toEqual([])
  })
})
