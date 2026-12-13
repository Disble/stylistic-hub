import { describe, expect, it } from 'vitest'
import type { StaticChecker, StaticFinding } from '../../ports/static-checker'
import { runStaticCheck } from './static-findings'

/** The text the findings below point into. */
const TEXT = 'Pienso de que ella dijo que ayer fue lentamente tranquilamente.'

/** A finding of `source` at the first occurrence of `word`. */
function find(
  word: string,
  source: StaticFinding['source'],
  rule = source === 'languagetool' ? 'QUEISMO' : 'STYLE_ECHO'
): StaticFinding {
  const start = TEXT.indexOf(word)
  return {
    rule,
    source,
    category: source === 'languagetool' ? 'gramatica' : 'estilo',
    start,
    end: start + word.length,
    text: word,
    replacements: [],
    message: 'm'
  }
}

/** A checker that answers the same findings for any text. */
function checker(findings: StaticFinding[]): StaticChecker {
  return { check: async () => findings }
}

describe('runStaticCheck', () => {
  it('records no findings when no checks are wired', async () => {
    expect(await runStaticCheck(TEXT, undefined)).toEqual([])
  })

  it('sorts by position and numbers the findings s1, s2, ... in that order', async () => {
    const result = await runStaticCheck(TEXT, {
      languageTool: checker([find('ayer', 'languagetool', 'B'), find('de que', 'languagetool', 'A')]),
      echoes: checker([]),
      groups: async () => ({ echoes: false })
    })

    expect(result.map(({ id, rule }) => [id, rule])).toEqual([
      ['s1', 'A'],
      ['s2', 'B']
    ])
  })

  it('leaves the echoes out unless the groups switch them on, without asking the checker', async () => {
    let asked = false
    const echoes: StaticChecker = {
      check: async () => {
        asked = true
        return [find('lentamente', 'stylistic-lint', 'STYLE_CACOPHONY')]
      }
    }
    const off = await runStaticCheck(TEXT, {
      languageTool: checker([find('de que', 'languagetool')]),
      echoes,
      groups: async () => ({ echoes: false })
    })
    expect(off.map((f) => f.source)).toEqual(['languagetool'])
    expect(asked).toBe(false)

    const on = await runStaticCheck(TEXT, {
      languageTool: checker([find('de que', 'languagetool')]),
      echoes,
      groups: async () => ({ echoes: true })
    })
    expect(on.map((f) => f.source)).toEqual(['languagetool', 'stylistic-lint'])
  })

  it('drops a finding that shares a character with an earlier one, LanguageTool first', async () => {
    const result = await runStaticCheck(TEXT, {
      languageTool: checker([find('que ella', 'languagetool')]),
      // «de que» ends where «que ella» starts: they share «que».
      echoes: checker([find('de que', 'stylistic-lint'), find('ayer', 'stylistic-lint')]),
      groups: async () => ({ echoes: true })
    })

    expect(result.map(({ id, source, text }) => [id, source, text])).toEqual([
      ['s1', 'languagetool', 'que ella'],
      ['s2', 'stylistic-lint', 'ayer']
    ])
  })

  it('keeps the first of two LanguageTool findings that overlap, and drops empty and out-of-text ones', async () => {
    const empty = { ...find('ayer', 'languagetool'), end: find('ayer', 'languagetool').start, text: '' }
    const outside = { ...find('ayer', 'languagetool'), start: 500, end: 504 }
    const result = await runStaticCheck(TEXT, {
      languageTool: checker([
        find('de que', 'languagetool', 'FIRST'),
        find('que', 'languagetool', 'SECOND'),
        empty,
        outside
      ]),
      echoes: checker([]),
      groups: async () => ({ echoes: false })
    })

    expect(result.map((f) => f.rule)).toEqual(['FIRST'])
  })

  it('keeps findings that touch without sharing a character', async () => {
    const result = await runStaticCheck('abcd', {
      languageTool: checker([
        { ...find('de que', 'languagetool'), start: 0, end: 2, text: 'ab' },
        { ...find('de que', 'languagetool'), start: 2, end: 4, text: 'cd' }
      ]),
      echoes: checker([]),
      groups: async () => ({ echoes: false })
    })

    expect(result.map((f) => f.id)).toEqual(['s1', 's2'])
  })

  it('gives LanguageTool unavailable as no findings: the echoes still count', async () => {
    const result = await runStaticCheck(TEXT, {
      languageTool: checker([]),
      echoes: checker([find('lentamente', 'stylistic-lint', 'STYLE_CACOPHONY')]),
      groups: async () => ({ echoes: true })
    })

    expect(result).toEqual([expect.objectContaining({ id: 's1', rule: 'STYLE_CACOPHONY' })])
  })
})
