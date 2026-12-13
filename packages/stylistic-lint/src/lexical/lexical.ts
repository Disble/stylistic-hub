import type { SpellEngine } from '../dictionary/index.js'
import type { Finding } from '../finding/index.js'
import { memoize } from '../memo/index.js'
import type { Token } from '../tokenize/index.js'
import { isAllCaps, isCapitalized, nameFinding, unknownWordFinding } from './lexical.helpers.js'
import { MAX_CACHED_FORMS } from './lexical.constants.js'
import type { LexicalOptions } from './lexical.types.js'

/**
 * The dictionary layer: flags words the dictionary does not know. Verdicts and suggestions are
 * cached per written form, so a long text pays the engine once per distinct word (proposal L2: about
 * 1.4 million distinct forms per second; a suggestion costs about 3 ms).
 */
export function createLexicalLayer(engine: SpellEngine, options: LexicalOptions = {}) {
  const userWords = new Set([...(options.userWords ?? [])].map((word) => word.normalize('NFC').toLowerCase()))
  const names = options.names ?? 'report'
  const maxAcronymLength = options.maxAcronymLength ?? 5
  const maxSuggestions = options.maxSuggestions ?? 5
  const isKnown = memoize((form) => engine.correct(form), MAX_CACHED_FORMS)
  const suggest = memoize((form) => engine.suggest(form).slice(0, maxSuggestions), MAX_CACHED_FORMS)

  /** The finding for one word, or `undefined` when the word is known, the writer's, or skipped. */
  const check = (token: Token): Finding | undefined => {
    if (userWords.has(token.norm)) return undefined
    const form = token.text.normalize('NFC')
    if (isKnown(form)) return undefined
    if (isAllCaps(form) && [...form].length <= maxAcronymLength) return undefined
    if (!isCapitalized(form) || token.sentenceStart) return unknownWordFinding(token, form, suggest(form))
    return names === 'skip' ? undefined : nameFinding(token)
  }

  return function lexical(tokens: readonly Token[]): Finding[] {
    const findings: Finding[] = []
    for (const token of tokens) {
      const finding = check(token)
      if (finding) findings.push(finding)
    }
    return findings
  }
}
