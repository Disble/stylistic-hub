import type { PortableWorkflowSuggestion, WorkflowSuggestion } from '../schemas'

/**
 * Normalizes one provider-portable suggestion into the internal discriminated union: a
 * track-change without a replacement, or whose replacement equals its anchor, is a comment.
 */
export function normalizeSuggestion(suggestion: PortableWorkflowSuggestion): WorkflowSuggestion {
  const { suggestedText, ...rest } = suggestion
  if (
    suggestion.type === 'comment-only' ||
    typeof suggestedText !== 'string' ||
    suggestedText === suggestion.anchor
  ) {
    return { ...rest, type: 'comment-only' }
  }
  return { ...rest, type: 'track-change', suggestedText }
}
