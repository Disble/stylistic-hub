import { describe, expect, it } from 'vitest'
import { analysisLines, hasStoredChange, linesIn, mergeKeepBoth } from './profile-merge.helpers'

describe('mergeKeepBoth', () => {
  it('combines edits that touch different lines', () => {
    expect(mergeKeepBoth('a\nb\nc', 'a\nB\nc', 'a\nb\nc\nd')).toBe('a\nB\nc\nd')
  })

  it('keeps mine, then theirs, where both changed the same line', () => {
    expect(mergeKeepBoth('a\nb', 'a\nmine', 'a\ntheirs')).toBe('a\nmine\ntheirs')
  })

  it('does not repeat a line both sides changed the same way', () => {
    expect(mergeKeepBoth('a\nb', 'a\nsame', 'a\nsame')).toBe('a\nsame')
  })

  it('returns the other side when one side did not change', () => {
    expect(mergeKeepBoth('a', 'a', 'a\nnew')).toBe('a\nnew')
    expect(mergeKeepBoth('a', 'a\nmine', 'a')).toBe('a\nmine')
  })
})

describe('analysisLines', () => {
  it('lists the lines the analysis added or rewrote', () => {
    expect(analysisLines('a\nb\nc', 'a\nB\nc\nd')).toEqual(['B', 'd'])
  })

  it('lists none when the text is the same', () => {
    expect(analysisLines('a\n', 'a\n')).toEqual([])
  })
})

describe('linesIn', () => {
  it('finds the lines of a text that equal one of the given lines, from zero', () => {
    expect(linesIn('a\nB\nc\nd', ['B', 'd'])).toEqual([1, 3])
  })
})

describe('hasStoredChange', () => {
  it('is true when the stored profile was written after the loaded one', () => {
    expect(hasStoredChange('2026-12-11T10:00:00Z', '2026-12-11T11:00:00Z')).toBe(true)
    expect(hasStoredChange(null, '2026-12-11T11:00:00Z')).toBe(true)
  })

  it('is false when the stored profile is older than the loaded one, or was read before its first write', () => {
    expect(hasStoredChange('2026-12-11T11:00:00Z', '2026-12-11T10:00:00Z')).toBe(false)
    expect(hasStoredChange('2026-12-11T10:00:00.500Z', '2026-12-11T10:00:00Z')).toBe(false)
    expect(hasStoredChange('2026-12-11T10:00:00Z', null)).toBe(false)
  })

  it('is false when they match', () => {
    expect(hasStoredChange('2026-12-11T10:00:00Z', '2026-12-11T10:00:00Z')).toBe(false)
    expect(hasStoredChange(null, null)).toBe(false)
  })
})
