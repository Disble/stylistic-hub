import snowball from 'snowball-stemmers'
import type { SpellEngine } from '../dictionary/index.js'
import type { Finding } from '../finding/index.js'
import { memoize } from '../memo/index.js'
import type { Token } from '../tokenize/index.js'
import { ECHO_MIN_LENGTH, ECHO_WINDOW, FUNCTION_WORDS, MAX_CACHED_STEMS } from './style.constants.js'
import { cacophonies, duplicates, echoFinding } from './style.helpers.js'
import type { StyleOptions } from './style.types.js'

/**
 * The style layer: lexical echoes (word-smith's "Repeticiones"), adjacent duplicates ("Palabras
 * duplicadas") and suffix cacophonies. Every finding is a low-severity comment except the duplicate,
 * whose fix is certain.
 */
export function createStyleLayer(engine: SpellEngine, options: StyleOptions = {}) {
  const stemmer = snowball.newStemmer('spanish')
  const window = options.echoWindow ?? ECHO_WINDOW
  const minLength = options.echoMinLength ?? ECHO_MIN_LENGTH
  const neverMark = new Set([...(options.neverMark ?? [])].map((w) => w.normalize('NFC').toLowerCase()))
  const stem = memoize((word) => stemmer.stem(word), MAX_CACHED_STEMS)

  /** «rápidamente» is an adverb because «rápida» is a word; «lamente» is not, «la» is too short. */
  const isMenteAdverb = (token: Token): boolean => {
    if (!token.norm.endsWith('mente')) return false
    const base = token.norm.slice(0, -'mente'.length)
    return [...base].length >= 3 && engine.correct(base)
  }

  /** Words too short, function words and the writer's `neverMark` are never echoes. */
  const skip = (token: Token): boolean =>
    [...token.norm].length < minLength || FUNCTION_WORDS.has(token.norm) || neverMark.has(token.norm)

  function echoes(tokens: readonly Token[]): Finding[] {
    const findings: Finding[] = []
    const last = new Map<string, { position: number; token: Token }>()
    let position = 0
    let paragraph = -1
    for (const token of tokens) {
      if (token.paragraph !== paragraph) {
        last.clear()
        paragraph = token.paragraph
      }
      if (skip(token)) continue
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
    return [...duplicates(text, tokens), ...echoes(tokens), ...cacophonies(tokens, isMenteAdverb)]
  }
}
