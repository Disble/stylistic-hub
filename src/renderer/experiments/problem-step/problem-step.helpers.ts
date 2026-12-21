import type { ExperimentProblem, ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { paragraphsOf, partsOf, producedBy, stepLabel } from '../../datasets/recorded-parts'
import { openedOf } from '../problem-analysis/problem-analysis.helpers'
import type { FoundProblem, MadeBy } from './problem-step.types'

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
  const { title, day } = openedOf(detail)
  return {
    part,
    suggestion,
    paragraph,
    document: `${title}, ${day}`,
    category: detail.suggestions.find(({ id }) => id === suggestionId)?.category ?? ''
  }
}

/** The step that made the suggestion, `Correction step`, and the version of its prompt; nothing when the record does not say. */
export function madeByOf({ part, suggestion }: FoundProblem): MadeBy | undefined {
  const maker = producedBy(part, suggestion)
  if (!maker) return undefined
  // A static finding is passed on by a model request, whose prompt did not make it.
  const span = part.spans.find(({ id, step }) => id === suggestion.spanId && step === maker)
  const version = span?.promptVersion ?? null
  return { step: `${stepLabel(maker)} step`, version }
}

/** `Part 2 of Chapter notes, Dec 17 · 3 suggestions in this part: 1 accepted, 2 rejected · s-2`; the undecided only when there are some. */
export function captionOf({ part, suggestion, document }: FoundProblem): string {
  const count = (decision: 'accept' | 'reject' | null) =>
    part.suggestions.filter((entry) => entry.decision === decision).length
  const total = part.suggestions.length
  const undecided = count(null)
  const decided = [
    `${count('accept')} accepted`,
    `${count('reject')} rejected`,
    ...(undecided > 0 ? [`${undecided} undecided`] : [])
  ].join(', ')
  return [
    `${part.label} of ${document}`,
    `${total} ${total === 1 ? 'suggestion' : 'suggestions'} in this part: ${decided}`,
    suggestion.id
  ].join(' · ')
}
