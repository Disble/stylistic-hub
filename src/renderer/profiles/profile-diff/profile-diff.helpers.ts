import { diffWordsWithSpace } from 'diff'
import type { DiffMark, DiffView } from './profile-diff.types'

/** Weaves `before` and `after` into one text: common words once, removed and added words each marked. */
export function buildDiffView(before: string, after: string): DiffView {
  let text = ''
  const marks: DiffMark[] = []
  for (const part of diffWordsWithSpace(before, after)) {
    if (part.added || part.removed)
      marks.push({
        from: text.length,
        to: text.length + part.value.length,
        kind: part.added ? 'added' : 'removed'
      })
    text += part.value
  }
  return { text, marks }
}

/** The zero-based lines of `text` that hold part of a mark, each once. */
export function markedLines(text: string, marks: DiffMark[]): number[] {
  const lines = new Set<number>()
  for (const { from, to } of marks) {
    const first = text.slice(0, from).split('\n').length - 1
    const last = text.slice(0, Math.max(from, to - 1)).split('\n').length - 1
    for (let line = first; line <= last; line += 1) lines.add(line)
  }
  return [...lines].sort((a, b) => a - b)
}
