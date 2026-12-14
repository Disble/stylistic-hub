import { describe, expect, it } from 'vitest'
import { createLinter } from './linter.js'

describe('createLinter', () => {
  const linter = createLinter()

  it('runs the style layer and sorts by position', () => {
    const text = 'El silencio fue un silencioso castigo. Lo dijo rápidamente y lentamente.'
    const findings = linter.lint(text)
    expect(findings.map((f) => f.rule)).toEqual(['STYLE_ECHO', 'STYLE_CACOPHONY'])
    for (const f of findings) {
      expect(text.slice(f.start, f.end)).toBe(f.text)
      expect(f.layer).toBe('style')
    }
  })

  it('keeps the echo when a repeated -mente adverb is also a cacophony', () => {
    expect(linter.lint('Corría rápidamente y rápidamente volvía.').map((f) => [f.rule, f.text])).toEqual([
      ['STYLE_ECHO', 'rápidamente']
    ])
  })

  it('keeps the cliché when an echo lies inside it', () => {
    expect(linter.lint('Sonrió de oreja a oreja.').map((f) => [f.rule, f.text])).toEqual([
      ['STYLE_CLICHE', 'de oreja a oreja']
    ])
  })

  it('never returns two findings that share a character', () => {
    const findings = linter.lint('La tormenta de la tormenta, y la tormenta otra vez.')
    expect(findings.length).toBeGreaterThan(0)
    for (let k = 1; k < findings.length; k += 1)
      expect(findings[k]!.start).toBeGreaterThanOrEqual(findings[k - 1]!.end)
  })

  it('passes the style options on', () => {
    const text = 'El camino era largo; el camino esperaba.'
    expect(linter.lint(text)).toHaveLength(1)
    expect(createLinter({ neverMark: ['camino'] }).lint(text)).toEqual([])
  })

  it('is deterministic', () => {
    const text = 'Pienso de que el camino y los caminos, rápidamente y lentamente.'
    expect(linter.lint(text)).toEqual(linter.lint(text))
  })

  it('returns nothing for clean text and for empty text', () => {
    expect(linter.lint('')).toEqual([])
    expect(linter.lint('El viejo pescador salió de su casa al amanecer.')).toEqual([])
  })
})
