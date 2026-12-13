import type { Finding } from '../finding/index.js'
import { SPACES_ONLY } from '../tokenize/index.js'
import type { Token } from '../tokenize/index.js'
import type { ContextRule, RuleHit, RuleInput } from './context.types.js'

/** Whether `left` and `right` are consecutive words separated by spaces only. */
export function adjacent(text: string, left: Token | undefined, right: Token | undefined): boolean {
  if (!left || !right || right.index !== left.index + 1) return false
  return SPACES_ONLY.test(text.slice(left.end, right.start))
}

/**
 * Whether the words `tokens[i]`, `tokens[i + 1]`, … match `sets` in order (by their NFC lower-case
 * form) and are separated by spaces only.
 */
export function sequence(
  text: string,
  tokens: readonly Token[],
  i: number,
  sets: readonly ReadonlySet<string>[]
): boolean {
  for (let k = 0; k < sets.length; k += 1) {
    const token = tokens[i + k]
    if (!token || !sets[k]!.has(token.norm)) return false
    if (k > 0 && !adjacent(text, tokens[i + k - 1], token)) return false
  }
  return true
}

/** `tokens[i - back]` and every word up to `tokens[i]` match `sets`, separated by spaces only. */
export function endsWith({ text, tokens, i }: RuleInput, sets: readonly ReadonlySet<string>[]): boolean {
  return i - (sets.length - 1) >= 0 && sequence(text, tokens, i - (sets.length - 1), sets)
}

/** Whether `tokens[i]` starts a clause: first word of a sentence, or after `, ; : ¿ ¡ « " — (`. */
export function startsClause(text: string, tokens: readonly Token[], i: number): boolean {
  const token = tokens[i]
  if (!token) return false
  if (token.sentenceStart) return true
  const previous = tokens[i - 1]
  // Punctuation after which a new clause starts.
  return /[,;:¿¡«"“—(]\s*$/.test(text.slice(previous ? previous.end : 0, token.start))
}

/** Whether the text right before `token` (after the previous word) ends with `¿` or `¡`. */
export function afterOpeningMark(text: string, tokens: readonly Token[], i: number, marks = '¿¡'): boolean {
  const token = tokens[i]
  if (!token) return false
  const previous = tokens[i - 1]
  const gap = text.slice(previous ? previous.end : 0, token.start).trimEnd()
  return gap.length > 0 && marks.includes(gap.charAt(gap.length - 1))
}

/** Gives `replacement` the capital initial of `source` ("Haber" → "A ver"). */
export function matchCase(source: string, replacement: string): string {
  const first = source.charAt(0)
  if (first === first.toLowerCase()) return replacement
  return replacement.charAt(0).toUpperCase() + replacement.slice(1)
}

/** A set from space-separated words. */
export function words(list: string): ReadonlySet<string> {
  return new Set(list.trim().split(/\s+/))
}

/** Whether `tokens[j]` starts a clause, or comes right after one of `words` with spaces only. */
export function startsClauseOrFollows(
  text: string,
  tokens: readonly Token[],
  j: number,
  words: ReadonlySet<string>
): boolean {
  const previous = tokens[j - 1]
  return (
    startsClause(text, tokens, j) ||
    (previous !== undefined && words.has(previous.norm) && adjacent(text, previous, tokens[j]))
  )
}

/**
 * The check of a rule for a fixed phrase whose last word is wrong: it fires on that word when the
 * words before it match `sets`, and offers `fix` in the word's case, as a `replacement` when
 * `certain`, otherwise as a comment's suggestion.
 */
export function lastWordOf(
  sets: readonly ReadonlySet<string>[],
  fix: string,
  certain: boolean,
  message: string
): ContextRule['check'] {
  return (input) => {
    if (!endsWith(input, sets)) return null
    const token = input.tokens[input.i]!
    const fixed = matchCase(token.text, fix)
    return {
      start: token.start,
      end: token.end,
      ...(certain ? { replacement: fixed } : { suggestions: [fixed] }),
      message
    }
  }
}

/** Whether `hit` shares a character with one of the last findings (hits come in text order). */
export function overlapsRecent(findings: readonly Finding[], hit: RuleHit): boolean {
  return findings.slice(-3).some((f) => f.start < hit.end && hit.start < f.end)
}

/** The finding of `rule` for `hit`. */
export function toFinding(text: string, rule: ContextRule, hit: RuleHit): Finding {
  return {
    rule: rule.id,
    layer: 'context',
    category: rule.category,
    severity: rule.severity,
    start: hit.start,
    end: hit.end,
    text: text.slice(hit.start, hit.end),
    ...(hit.replacement !== undefined ? { replacement: hit.replacement } : {}),
    ...(hit.suggestions !== undefined ? { suggestions: hit.suggestions } : {}),
    message: hit.message,
    ...(rule.ref !== undefined ? { ref: rule.ref } : {})
  }
}
