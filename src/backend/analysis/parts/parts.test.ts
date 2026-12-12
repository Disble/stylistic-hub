import { describe, expect, it } from 'vitest'
import { splitIntoParts } from './parts'

describe('splitIntoParts', () => {
  it('keeps an empty chunk as one empty part', () => {
    expect(splitIntoParts('')).toEqual([''])
  })

  it('keeps a chunk that fits as one part', () => {
    expect(splitIntoParts('Uno.\nDos.', 100)).toEqual(['Uno.\nDos.'])
  })

  it('splits at paragraph ends, packing paragraphs up to the limit', () => {
    const text = ['aaaa', 'bbbb', 'cccc', 'dddd'].join('\n')

    expect(splitIntoParts(text, 10)).toEqual(['aaaa\nbbbb\n', 'cccc\ndddd'])
  })

  it('never splits a paragraph, even one longer than the limit', () => {
    const text = `corto\n${'x'.repeat(30)}\nfin`

    expect(splitIntoParts(text, 10)).toEqual(['corto\n', `${'x'.repeat(30)}\n`, 'fin'])
  })

  it('loses no character, so every suggestion context stays inside one part', () => {
    const text = 'Primero.\n\nSegundo párrafo.\r\nTercero.\n'

    expect(splitIntoParts(text, 12).join('')).toBe(text)
  })
})
