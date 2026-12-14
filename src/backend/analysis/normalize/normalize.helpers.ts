import type { PortableWorkflowSuggestion, WorkflowSuggestion } from '../schemas'

/**
 * Normalizes one provider-portable suggestion into the internal discriminated union: a
 * track-change without a replacement, or whose replacement equals its anchor, is a comment.
 */
export function normalizeSuggestion(suggestion: PortableWorkflowSuggestion): WorkflowSuggestion {
  // `covers` only tells the hub which findings the model merged; the stored suggestion has no use for it.
  const { suggestedText, ...withCovers } = suggestion
  const rest = { ...withCovers }
  delete rest.covers
  if (
    suggestion.type === 'comment-only' ||
    typeof suggestedText !== 'string' ||
    suggestedText === suggestion.anchor
  ) {
    return { ...rest, type: 'comment-only' }
  }
  return { ...rest, type: 'track-change', suggestedText }
}
