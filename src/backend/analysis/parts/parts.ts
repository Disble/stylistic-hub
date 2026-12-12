import { MAX_PART_CHARS } from './parts.constants'

/**
 * Splits a chunk into parts at paragraph ends, packing paragraphs up to `max` characters. A
 * paragraph is never cut, so a suggestion's context never spans two parts; one longer than `max`
 * becomes a part of its own. Joining the parts gives back the chunk.
 */
export function splitIntoParts(text: string, max = MAX_PART_CHARS): string[] {
  const paragraphs = text.match(/[^\n]*\n|[^\n]+$/g) ?? [text]
  const parts: string[] = []
  let current = ''
  for (const paragraph of paragraphs) {
    if (current && current.length + paragraph.length > max) {
      parts.push(current)
      current = ''
    }
    current += paragraph
  }
  parts.push(current)
  return parts
}
