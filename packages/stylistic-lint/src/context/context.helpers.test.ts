import { describe, expect, it } from 'vitest'
import { tokenize } from '../tokenize/index.js'
import type { Token } from '../tokenize/index.js'
import { adjacent, afterOpeningMark, startsClause } from './context.helpers.js'

describe('context helpers', () => {
  it('adjacent: only consecutive words separated by spaces', () => {
    const text = 'uno dos, tres'
    const [uno, dos, tres] = tokenize(text)
    expect(adjacent(text, uno, dos)).toBe(true)
    expect(adjacent(text, dos, tres)).toBe(false)
    expect(adjacent(text, uno, tres)).toBe(false)
    expect(adjacent(text, undefined, uno)).toBe(false)
    expect(adjacent(text, uno, undefined)).toBe(false)
  })

  it('startsClause: false past the last token; the text before a first word counts from 0', () => {
    const text = '¿y si'
    const tokens = tokenize(text)
    expect(startsClause(text, tokens, 5)).toBe(false)
    // A first token that does not start a sentence (a caller's own slice): the gap is the text before it.
    const inner: Token[] = [{ ...tokens[0]!, sentenceStart: false }]
    expect(startsClause(text, inner, 0)).toBe(true)
  })

  it('afterOpeningMark: false past the last token; reads the text before a first word', () => {
    const text = '¡que'
    const tokens = tokenize(text)
    expect(afterOpeningMark(text, tokens, 3)).toBe(false)
    expect(afterOpeningMark(text, tokens, 0)).toBe(true)
    expect(afterOpeningMark(text, tokens, 0, '¿')).toBe(false)
  })
})
