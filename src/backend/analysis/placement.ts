// Copied from stylistic-addon@67680b9, beta 1.3.1-beta.6 (addressSuggestions.helpers.ts and the
// placement loop of addressSuggestions.ts). Hub changes: it works on one part, not the whole
// analysis text, and it only keeps or drops, so it carries no refusal reasons. The add-in places a
// suggestion by these rules; one the hub keeps that the add-in then refuses would be lost in Word
// without a count.
import type { WorkflowSuggestion } from './schemas'

/** A half-open range of characters of a text. */
interface TextSpan {
  start: number
  end: number
}

/**
 * Start offsets of every occurrence of `needle` in `haystack`, overlapping ones included. The
 * needle is never empty: only complete suggestions are located, and a non-blank text keeps a
 * character once its whitespace is removed.
 */
function occurrences(needle: string, haystack: string): number[] {
  const starts: number[] = []
  let index = haystack.indexOf(needle)
  while (index >= 0) {
    starts.push(index)
    index = haystack.indexOf(needle, index + 1)
  }
  return starts
}

/** Removes whitespace only, keeping the original index of each kept character. */
function withoutWhitespace(text: string): { text: string; indices: number[] } {
  const indices: number[] = []
  let stripped = ''
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index)
    if (/\s/.test(character)) continue
    stripped += character
    indices.push(index)
  }
  return { text: stripped, indices }
}

/** Every match of `needle` in `haystack`: exact ones, or else those that ignore whitespace. */
function locateText(needle: string, haystack: string): TextSpan[] {
  const exact = occurrences(needle, haystack)
  if (exact.length > 0) return exact.map((start) => ({ start, end: start + needle.length }))
  const strippedNeedle = withoutWhitespace(needle).text
  const strippedHaystack = withoutWhitespace(haystack)
  // Every match lies within the stripped text, so both indices exist.
  return occurrences(strippedNeedle, strippedHaystack.text).map((start) => ({
    start: strippedHaystack.indices[start]!,
    end: strippedHaystack.indices[start + strippedNeedle.length - 1]! + 1
  }))
}

/** Whether two spans share at least one character. */
function intersects(left: TextSpan, right: TextSpan): boolean {
  return left.start < right.end && right.start < left.end
}

/**
 * The one span of `text` that the suggestion's anchor names inside its context, or `null` when
 * the add-in would refuse it: a line break in a replacement, or a context or an anchor that
 * appears no time or more than once.
 */
function anchorSpan(suggestion: WorkflowSuggestion, text: string): TextSpan | null {
  if (suggestion.type === 'track-change' && /[\n\r]/.test(suggestion.suggestedText)) return null
  const [context, ...otherContexts] = locateText(suggestion.context, text)
  if (!context || otherContexts.length > 0) return null
  const [anchor, ...otherAnchors] = locateText(suggestion.anchor, text.slice(context.start, context.end))
  if (!anchor || otherAnchors.length > 0) return null
  return { start: context.start + anchor.start, end: context.start + anchor.end }
}

/**
 * Whether the anchor, context and justification are not blank. The add-in refuses an empty anchor;
 * the hub also drops a suggestion with nothing to show the author.
 */
function complete(suggestion: WorkflowSuggestion): boolean {
  return Boolean(suggestion.anchor.trim() && suggestion.context.trim() && suggestion.justification.trim())
}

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
