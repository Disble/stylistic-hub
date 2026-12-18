import type { PortableWorkflowSuggestion, WorkflowSuggestion } from '../schemas'
import { NORMATIVE_CATEGORIES } from './normalize.constants'

/**
 * Normalizes one provider-portable suggestion into the internal discriminated union: a
 * track-change without a replacement, or whose replacement equals its anchor, is a comment.
 */
export function normalizeSuggestion(suggestion: PortableWorkflowSuggestion): WorkflowSuggestion {
  // `covers` only tells the hub which findings the model merged, and `kind` only sets the labels below;
  // the stored suggestion has no use for either.
  const { suggestedText, ...withCovers } = suggestion
  const rest = { ...withCovers, ...labelsFor(suggestion) }
  delete rest.covers
  delete rest.kind
  if (
    suggestion.type === 'comment-only' ||
    typeof suggestedText !== 'string' ||
    suggestedText === suggestion.anchor
  ) {
    return { ...rest, type: 'comment-only' }
  }
  return { ...rest, type: 'track-change', suggestedText }
}

/**
 * The category and severity the case the model declared allows, so the prompt's <metodo> holds in
 * code: an improvement never reads as a broken norm nor goes above medium, and a valid variant,
 * worth a note only when the document uses both forms, is low. An error, or no case, keeps its labels.
 */
function labelsFor({ kind, category, severity }: PortableWorkflowSuggestion) {
  if (kind === 'mejora')
    return {
      category: NORMATIVE_CATEGORIES.includes(category) ? 'estilo' : category,
      severity: severity === 'high' ? 'medium' : severity
    } as const
  if (kind === 'variante') return { category, severity: 'low' } as const
  return { category, severity }
}
