import snowball from 'snowball-stemmers'
import type { Finding } from '../finding/index.js'
import { memoize } from '../memo/index.js'
import type { Token } from '../tokenize/index.js'
import {
  CLICHES,
  ECHO_MIN_LENGTH,
  ECHO_WINDOW,
  FUNCTION_WORDS,
  MAX_CACHED_STEMS,
  MENTE_MIN_BASE,
  NOT_ADVERBS_IN_MENTE
} from './style.constants.js'
import { cacophonies, clicheExpression, cliches, echoFinding } from './style.helpers.js'
import type { StyleOptions } from './style.types.js'

/**
 * The style layer: lexical echoes (word-smith's "Repeticiones"), suffix cacophonies and worn-out phrases, all
 * low-severity and without a `replacement`. Adjacent duplicates were removed (STYLE_DUPLICATE is a
 * retired id): «¿Que qué?» repeats a word on purpose (L16).
 */
export function createStyleLayer(options: StyleOptions = {}) {
  const stemmer = snowball.newStemmer('spanish')
  const window = options.echoWindow ?? ECHO_WINDOW
  const minLength = options.echoMinLength ?? ECHO_MIN_LENGTH
  const neverMark = new Set([...(options.neverMark ?? [])].map((w) => w.normalize('NFC').toLowerCase()))
  const stem = memoize((word) => stemmer.stem(word), MAX_CACHED_STEMS)
  const clicheExpressions = CLICHES.map(clicheExpression)

  /**
   * A word ending in -mente is an adverb when its base has at least `MENTE_MIN_BASE` letters («rápida»
   * in «rápidamente») and it is not one of the listed non-adverbs («lamente», «vehemente»). There is
   * no dictionary: the rule was checked against the old dictionary-based one (docs/measurements.md).
   */
  const isMenteAdverb = (token: Token): boolean =>
    token.norm.endsWith('mente') &&
    [...token.norm].length - 'mente'.length >= MENTE_MIN_BASE &&
    !NOT_ADVERBS_IN_MENTE.has(token.norm)

  /** Words too short, function words and the writer's `neverMark` are never echoes. */
  const skip = (token: Token): boolean =>
    [...token.norm].length < minLength || FUNCTION_WORDS.has(token.norm) || neverMark.has(token.norm)

  function echoes(tokens: readonly Token[]): Finding[] {
    // A name is any word written with a capital in the middle of a sentence somewhere in the text, so
    // «Mateo» at the start of a sentence is a name too. Repeating a character's name is not a style
    // fault, and LanguageTool, not this layer, judges whether a name is a misspelling (T13).
    const names = new Set(
      tokens.filter((t) => !t.sentenceStart && t.text[0] !== t.norm[0]).map((t) => t.norm)
    )
    const findings: Finding[] = []
    const last = new Map<string, { position: number; token: Token }>()
    let position = 0
    let paragraph = -1
    for (const token of tokens) {
      if (token.paragraph !== paragraph) {
        last.clear()
        paragraph = token.paragraph
      }
      if (skip(token) || names.has(token.norm)) continue
      const key = stem(token.norm)
      const earlier = last.get(key)
      if (earlier && position - earlier.position <= window) {
        findings.push(echoFinding(token, earlier.token, position - earlier.position))
      }
      last.set(key, { position, token })
      position += 1
    }
    return findings
  }

  return function style(text: string, tokens: readonly Token[]): Finding[] {
    // Clichés first: an echo inside one («de oreja a oreja») is the phrase's own repetition, and the
    // linter keeps the earlier of two findings that overlap.
    return [...cliches(text, clicheExpressions), ...echoes(tokens), ...cacophonies(tokens, isMenteAdverb)]
  }
}
