// Copied from stylistic-addon@67680b9, beta 1.3.1-beta.6 (addressSuggestions.helpers.ts and the
// placement loop of addressSuggestions.ts). Hub changes: it works on one part, not the whole
// analysis text, and it only keeps or drops, so it carries no refusal reasons. The add-in places a
// suggestion by these rules; one the hub keeps that the add-in then refuses would be lost in Word
// without a count.
import type { WorkflowSuggestion } from '../schemas'
import { anchorSpan, complete, intersects } from './placement.helpers'
import type { TextSpan } from './placement.types'

/**
 * Keeps, in order, the suggestions the add-in can place in `text`, the part they were made for,
 * and counts the rest. A suggestion is placed on the one span its anchor names inside its
 * context; a span that crosses the end of a paragraph, or shares a character with the span of a
 * suggestion kept earlier, is dropped too, so two suggestions never claim the same text.
 */
export function placeable(
  text: string,
  suggestions: WorkflowSuggestion[]
): { suggestions: WorkflowSuggestion[]; dropped: number } {
  const kept: WorkflowSuggestion[] = []
  const taken: TextSpan[] = []
  for (const suggestion of suggestions) {
    const span = complete(suggestion) ? anchorSpan(suggestion, text) : null
    if (!span || text.slice(span.start, span.end).includes('\n')) continue
    if (taken.some((other) => intersects(other, span))) continue
    taken.push(span)
    kept.push(suggestion)
  }
  return { suggestions: kept, dropped: suggestions.length - kept.length }
}
