import type { StaticFinding, StaticFindingCategory } from '../../ports/static-checker'
import {
  CATEGORY_BY_LT_CATEGORY,
  CHECK_TIMEOUT_MS,
  CATEGORY_BY_LT_ISSUE_TYPE,
  FALLBACK_CATEGORY,
  SPELLER_RULE
} from './languagetool.constants'
import type { LanguageToolMatch } from './languagetool.types'

/** The hub category of a match: its LanguageTool category first, then its issue type, then grammar. */
export function categoryOf({
  category,
  issueType
}: {
  category: string
  issueType: string | undefined
}): StaticFindingCategory {
  return (
    CATEGORY_BY_LT_CATEGORY[category] ??
    (issueType === undefined ? undefined : CATEGORY_BY_LT_ISSUE_TYPE[issueType]) ??
    FALLBACK_CATEGORY
  )
}

/** Whether the word starts with a lowercase letter, which a name and a sentence's first word do not. */
function startsLowercase(word: string): boolean {
  const first = word.charAt(0)
  return first !== first.toUpperCase()
}

/**
 * The findings of a check. A match that does not lie inside the text is skipped. A speller match
 * stays only when its word starts lowercase and the speller flags it exactly once in this text:
 * names and invented words repeat, and the model discards what remains (S6, L24).
 */
export function findingsOf(text: string, matches: readonly LanguageToolMatch[]): StaticFinding[] {
  const placed = matches
    .filter((match) => match.offset >= 0 && match.length > 0 && match.offset + match.length <= text.length)
    .map((match) => ({ match, word: text.slice(match.offset, match.offset + match.length) }))
  const spelled = new Map<string, number>()
  for (const { match, word } of placed)
    if (match.rule.id === SPELLER_RULE) spelled.set(word, (spelled.get(word) ?? 0) + 1)
  return placed
    .filter(
      ({ match, word }) =>
        match.rule.id !== SPELLER_RULE || (startsLowercase(word) && spelled.get(word) === 1)
    )
    .map(({ match, word }) => ({
      rule: match.rule.id,
      source: 'languagetool',
      category: categoryOf({ category: match.rule.category.id, issueType: match.rule.issueType }),
      start: match.offset,
      end: match.offset + match.length,
      text: word,
      replacements: match.replacements.map((replacement) => replacement.value),
      message: match.message
    }))
}

/** Reads how a failed check ended, for the one log line. */
export function reasonOf(error: unknown): string {
  if (error instanceof DOMException && error.name === 'TimeoutError')
    return `timeout after ${CHECK_TIMEOUT_MS / 1000} s`
  return error instanceof Error ? error.message : String(error)
}
