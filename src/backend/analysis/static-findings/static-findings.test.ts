import { describe, expect, it } from 'vitest'
import type { StaticChecker, StaticFinding } from '../../ports/static-checker'
import { placeable } from '../placement'
import type { WorkflowSuggestion } from '../schemas'
import { passThroughSuggestions, runStaticCheck } from './static-findings'
import type { StaticCheckFinding } from './static-findings.types'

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

describe('passThroughSuggestions', () => {
  const sentence = 'Ayer fuistes al mercado. Luego volvió pronto, pronto y callado.'
  const finding = (word: string, over: Partial<StaticCheckFinding> = {}, from = 0): StaticCheckFinding => {
    const start = sentence.indexOf(word, from)
    return {
      id: 's1',
      rule: 'R',
      source: 'languagetool',
      category: 'gramatica',
      start,
      end: start + word.length,
      text: word,
      replacements: ['fuiste'],
      message: 'Concordancia con «tú».',
      ...over
    }
  }

  it('builds a track-change that placement can place, from the finding own place and first replacement', () => {
    const found = finding('fuistes', { replacements: ['fuiste', 'fuisteis'] })
    const [suggestion, ...rest] = passThroughSuggestions(sentence, [found], ['s1'])
    expect(rest).toEqual([])
    expect(suggestion).toEqual({
      type: 'track-change',
      anchor: 'fuistes',
      suggestedText: 'fuiste',
      context: expect.stringContaining('fuistes'),
      justification: 'Concordancia con «tú».',
      category: 'gramatica',
      severity: 'medium'
    })
    const placed = placeable(sentence, passThroughSuggestions(sentence, [found], ['s1']))
    expect(placed).toEqual({ suggestions: [suggestion], dropped: 0 })
  })

  it('gives a repeated word a context in which it occurs once', () => {
    const second = finding('pronto', { id: 's2', replacements: ['enseguida'], category: 'estilo' }, 40)
    expect(second.start).toBeGreaterThan(sentence.indexOf('pronto'))
    const suggestions = passThroughSuggestions(sentence, [second], ['s2'])
    expect(placeable(sentence, suggestions).suggestions).toHaveLength(1)
    const { context, anchor } = suggestions[0]!
    expect(context.indexOf(anchor)).toBe(context.lastIndexOf(anchor))
    expect(sentence.indexOf(context) + context.indexOf(anchor)).toBe(second.start)
  })

  it('ignores unknown ids and findings without a replacement', () => {
    const bare = finding('fuistes', { replacements: [] })
    expect(passThroughSuggestions(sentence, [bare], ['s1'])).toEqual([])
    expect(passThroughSuggestions(sentence, [finding('fuistes')], ['s9'])).toEqual([])
    expect(passThroughSuggestions(sentence, [finding('fuistes')], undefined)).toEqual([])
  })

  it('keeps the context inside the finding line, and skips a finding whose line repeats elsewhere', () => {
    const lines = 'Primera línea.\nAyer fuistes al mercado.\nAyer fuistes al mercado.'
    const second = lines.lastIndexOf('fuistes')
    const base = finding('fuistes')
    const at = (start: number): StaticCheckFinding => ({ ...base, start, end: start + 7 })
    expect(passThroughSuggestions(lines, [at(second)], ['s1'])).toEqual([])
    const unique = 'Primera línea.\nAyer fuistes al mercado.\nOtra línea.'
    const [suggestion] = passThroughSuggestions(unique, [at(unique.indexOf('fuistes'))], ['s1'])
    expect(suggestion?.context).not.toContain('\n')
  })

  it('skips a replacement equal to the flagged text', () => {
    expect(
      passThroughSuggestions(sentence, [finding('fuistes', { replacements: ['fuistes'] })], ['s1'])
    ).toEqual([])
  })

  it('does not apply a finding twice: placement drops the repeated suggestion', () => {
    const suggestions = passThroughSuggestions(sentence, [finding('fuistes')], ['s1', 's1'])
    expect(placeable(sentence, suggestions).suggestions).toHaveLength(1)
  })

  it('loses to a model suggestion that overlaps it, when the model comes first', () => {
    const model: WorkflowSuggestion = {
      type: 'track-change',
      context: 'Ayer fuistes al mercado.',
      anchor: 'Ayer fuistes al',
      suggestedText: 'Ayer fuiste al',
      justification: 'j',
      category: 'gramatica',
      severity: 'high'
    }
    const all = [model, ...passThroughSuggestions(sentence, [finding('fuistes')], ['s1'])]
    expect(placeable(sentence, all)).toEqual({ suggestions: [model], dropped: 1 })
  })
})
