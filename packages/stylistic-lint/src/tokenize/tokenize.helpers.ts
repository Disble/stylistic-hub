import { NOT_PROSE } from './tokenize.constants.js'

/**
 * A test for "this offset lies inside a link or an e-mail address" over `text`. It must be asked
 * with offsets in increasing order, so the whole text costs one pass over its links.
 */
export function insideNotProse(text: string): (offset: number) => boolean {
  const spans = [...text.matchAll(NOT_PROSE)].map((m) => ({ start: m.index, end: m.index + m[0].length }))
  let next = 0
  return (offset) => {
    while (next < spans.length && spans[next]!.end <= offset) next += 1
    return next < spans.length && spans[next]!.start <= offset
  }
}

/** How many line breaks `gap` holds: each one starts a new paragraph. */
export function lineBreaks(gap: string): number {
  let count = 0
  for (const character of gap) if (character === '\n') count += 1
  return count
}
