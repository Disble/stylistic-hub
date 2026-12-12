import { describe, expect, it } from 'vitest'
import { insertAtCaret } from './pi-composer.helpers'

describe('insertAtCaret', () => {
  it('starts an empty message with the text, caret after it', () => {
    expect(insertAtCaret('', 0, 0, 'make it shorter')).toEqual({ value: 'make it shorter', caret: 15 })
  })

  it('adds a space before text that would touch a word, and after text that would', () => {
    expect(insertAtCaret('Please', 6, 6, 'rewrite')).toEqual({ value: 'Please rewrite', caret: 14 })
    expect(insertAtCaret('this', 0, 0, 'Fix')).toEqual({ value: 'Fix this', caret: 4 })
    expect(insertAtCaret('ab', 1, 1, 'X')).toEqual({ value: 'a X b', caret: 4 })
  })

  it('adds no space next to whitespace', () => {
    expect(insertAtCaret('Hello ', 6, 6, 'there')).toEqual({ value: 'Hello there', caret: 11 })
    expect(insertAtCaret('a\nb', 2, 2, 'x')).toEqual({ value: 'a\nx b', caret: 4 })
  })

  it('replaces the selection', () => {
    expect(insertAtCaret('keep this', 5, 9, 'that')).toEqual({ value: 'keep that', caret: 9 })
  })
})
