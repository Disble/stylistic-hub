import { describe, expect, it } from 'vitest'
import { tokenize } from './tokenize.js'

describe('tokenize', () => {
  it('gives UTF-16 offsets into the original string', () => {
    const text = '¿Adónde vas, niña? —preguntó.'
    for (const token of tokenize(text)) expect(text.slice(token.start, token.end)).toBe(token.text)
    expect(tokenize(text).map((t) => t.text)).toEqual(['Adónde', 'vas', 'niña', 'preguntó'])
  })

  it('keeps offsets right after characters outside the BMP', () => {
    const text = 'Hola 😀 mundo'
    const [, mundo] = tokenize(text)
    expect(mundo!.start).toBe(8)
    expect(text.slice(mundo!.start, mundo!.end)).toBe('mundo')
  })

  it('compares in NFC but slices the original NFD text', () => {
    const nfd = 'canción'
    const [token] = tokenize(nfd)
    expect(token!.text).toBe(nfd)
    expect(token!.norm).toBe('canción')
  })

  it('skips words with digits, links and e-mail addresses', () => {
    const text = 'Ver https://example.com/ruta o escribir a ana@correo.com el día 3 con R2D2 y mesa_1.'
    expect(tokenize(text).map((t) => t.text)).toEqual(['Ver', 'o', 'escribir', 'a', 'el', 'día', 'con', 'y'])
  })

  it('counts paragraphs and sentences', () => {
    const tokens = tokenize('Uno dos. Tres\ncuatro')
    expect(tokens.map((t) => [t.text, t.paragraph, t.sentence, t.sentenceStart])).toEqual([
      ['Uno', 0, 0, true],
      ['dos', 0, 0, false],
      ['Tres', 0, 1, true],
      ['cuatro', 1, 2, true]
    ])
  })

  it('does not start a sentence after a skipped word', () => {
    const [, second] = tokenize('R2D2 dijo hola')
    expect(second!.text).toBe('hola')
    expect(second!.sentenceStart).toBe(false)
  })
})
