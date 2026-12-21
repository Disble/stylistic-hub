import type { OpenedAnalysis } from '../DatasetsScreen/datasets-screen.types'
import type { PartSuggestion, RecordedPart } from '../recorded-parts'
import { DECISION_WORDS } from './start-experiment-dialog.constants'

/**
 * `It starts from this suggestion: «. —Cerró» → « —cerró», rejected in part 2 of Capítulo de prueba. Your agent plans
 * the tests; nothing runs until you start one.` A comment has no replacement, so only the words it is about show.
 */
export function startsFrom(suggestion: PartSuggestion, part: RecordedPart, opened: OpenedAnalysis): string {
  const change =
    suggestion.replacement === undefined
      ? `«${suggestion.anchor}»`
      : `«${suggestion.anchor}» → «${suggestion.replacement}»`
  const decision = DECISION_WORDS[suggestion.decision ?? 'none']
  return `It starts from this suggestion: ${change}, ${decision} in ${part.label.toLowerCase()} of ${opened.title}. Your agent plans the tests; nothing runs until you start one.`
}
