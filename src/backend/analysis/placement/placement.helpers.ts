import type { WorkflowSuggestion } from '../schemas'
import type { TextSpan } from './placement.types'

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
export function intersects(left: TextSpan, right: TextSpan): boolean {
  return left.start < right.end && right.start < left.end
}

/**
 * The one span of `text` that the suggestion's anchor names inside its context, or `null` when
 * the add-in would refuse it: a line break in a replacement, or a context or an anchor that
 * appears no time or more than once.
 */
export function anchorSpan(suggestion: WorkflowSuggestion, text: string): TextSpan | null {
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
export function complete(suggestion: WorkflowSuggestion): boolean {
  return Boolean(suggestion.anchor.trim() && suggestion.context.trim() && suggestion.justification.trim())
}
