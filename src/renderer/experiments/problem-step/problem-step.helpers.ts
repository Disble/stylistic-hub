import type { ExperimentProblem, ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { paragraphsOf, partsOf } from '../../datasets/recorded-parts'
import { rowName } from '../../metrics/metrics-breakdown'
import { DECISION_WORDS } from './problem-step.constants'
import type { FoundProblem } from './problem-step.types'

/** The suggestion of the problem in the recorded analysis, with its part, its paragraph and the document; nothing when the record lacks it. */
export function findProblem(
  detail: ObservabilityAnalysisDetail,
  { suggestionId, chunkId, part: number }: ExperimentProblem
): FoundProblem | undefined {
  const part = partsOf(detail).find((entry) => entry.chunkId === chunkId && entry.part === number)
  const suggestion = part?.suggestions.find(({ id }) => id === suggestionId)
  if (!part || !suggestion) return undefined
  const paragraph = paragraphsOf(part).find((entry) =>
    entry.some((segment) => segment.kind === 'suggestion' && segment.suggestion.id === suggestionId)
  )
  return {
    part,
    suggestion,
    paragraph,
    document: rowName('document', detail.documentKey, detail.documentTitle)
  }
}

/** `«original» → «replacement» · rejected by the author in Word · id · part 2 · Document`. */
export function captionOf({ part, suggestion, document }: FoundProblem): string {
  const change =
    suggestion.replacement === undefined
      ? `«${suggestion.anchor}»`
      : `«${suggestion.anchor}» → «${suggestion.replacement}»`
  return [
    change,
    DECISION_WORDS[suggestion.decision ?? 'none'],
    suggestion.id,
    part.label.toLowerCase(),
    document
  ].join(' · ')
}
