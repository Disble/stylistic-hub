import { diffLines, diffWordsWithSpace } from 'diff'
import { MAX_PAIRS, SHORT_COMMON, SIMILAR_LINE, TRAILING_BREAKS } from './profile-diff.constants'
import type { DiffMark, DiffView } from './profile-diff.types'

/** A run of changes: the words only the old text has and the words only the new text has. */
interface Change {
  removed: string
  added: string
}

/** Whether an unchanged stretch is too small to stand between two marks: a few characters, on one line. */
function isShort(common: string): boolean {
  return !common.includes('\n') && common.trim().length <= SHORT_COMMON
}

/**
 * The changes of `before` into `after` as whole runs: word changes that only a space or a short word
 * apart become one removed run and one added run, so a rewritten phrase reads as two marks and not as
 * a string of islands.
 */
function wordParts(before: string, after: string): (string | Change)[] {
  const parts: (string | Change)[] = []
  for (const part of diffWordsWithSpace(before, after)) {
    if (!part.added && !part.removed) {
      parts.push(part.value)
      continue
    }
    let last = parts[parts.length - 1]
    const gap = typeof last === 'string' ? last : undefined
    const earlier = parts[parts.length - 2]
    if (gap !== undefined && isShort(gap) && typeof earlier === 'object') {
      earlier.removed += gap
      earlier.added += gap
      parts.pop()
      last = earlier
    }
    if (typeof last !== 'object') {
      last = { removed: '', added: '' }
      parts.push(last)
    }
    if (part.added) last.added += part.value
    else last.removed += part.value
  }
  return parts
}

/** The lines of a block, each with its line break. */
function linesOf(block: string): string[] {
  return block.split(/(?<=\n)/)
}

/** How much of the longer of two lines is common to both, from 0 to 1. */
function similarity(a: string, b: string): number {
  const common = diffWordsWithSpace(a, b)
    .filter((part) => !part.added && !part.removed)
    .reduce((sum, part) => sum + part.value.length, 0)
  return common / Math.max(a.trim().length, b.trim().length, 1)
}

/** The similarity two lines add to a pairing, or `-1` when they are not an edit of each other. */
function pairGain(score: number[][], i: number, j: number): number {
  const value = score[i - 1]?.[j - 1] ?? 0
  return value >= SIMILAR_LINE ? value : -1
}

/** The value of a cell of the pairing table, `0` outside it. */
function cell(table: number[][], i: number, j: number): number {
  return table[i]?.[j] ?? 0
}

/** `best[i][j]`: the most similarity a pairing of the first i removed and the first j added lines can hold. */
function pairingTable(score: number[][], rows: number, cols: number): number[][] {
  const best = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0))
  for (let i = 1; i <= rows; i += 1) {
    for (let j = 1; j <= cols; j += 1) {
      const gain = pairGain(score, i, j)
      const paired = gain < 0 ? -1 : cell(best, i - 1, j - 1) + gain
      best[i]![j] = Math.max(paired, cell(best, i - 1, j), cell(best, i, j - 1))
    }
  }
  return best
}

/** The step that led to the cell `(i, j)` of the pairing table: the index on each side, `-1` for no line. */
function stepBack(best: number[][], score: number[][], i: number, j: number): [number, number] {
  const here = cell(best, i, j)
  const gain = i > 0 && j > 0 ? pairGain(score, i, j) : -1
  if (gain >= 0 && here === cell(best, i - 1, j - 1) + gain) return [i - 1, j - 1]
  // Added lines are taken first from the end, so they come after the removed ones.
  if (j > 0 && here === cell(best, i, j - 1)) return [-1, j - 1]
  return [i - 1, -1]
}

/**
 * Pairs the lines of a removed block with the lines of the block that replaces it, in order, leaving
 * unpaired the ones that are not an edit of any line on the other side: those are removed or added whole.
 * Returns, per step, the index on each side (`-1` for no line).
 */
function pairLines(removed: string[], added: string[]): [number, number][] {
  const score = removed.map((a) => added.map((b) => similarity(a, b)))
  const best = pairingTable(score, removed.length, added.length)
  const steps: [number, number][] = []
  let i = removed.length
  let j = added.length
  while (i > 0 || j > 0) {
    const step = stepBack(best, score, i, j)
    steps.push(step)
    if (step[0] >= 0) i -= 1
    if (step[1] >= 0) j -= 1
  }
  return steps.reverse()
}

/** What replaces a block of lines with another: edited lines get word marks, the rest are removed or added whole. */
function replacement(removed: string, added: string): (string | Change)[] {
  const before = linesOf(removed)
  const after = linesOf(added)
  if (before.length * after.length > MAX_PAIRS) return wordParts(removed, added)
  // As many lines come out as went in: each one was rewritten in place.
  if (before.length === after.length) return before.flatMap((line, at) => wordParts(line, after[at] ?? ''))
  return pairLines(before, after).flatMap(([a, b]) => {
    if (a >= 0 && b >= 0) return wordParts(before[a] ?? '', after[b] ?? '')
    return [{ removed: a >= 0 ? (before[a] ?? '') : '', added: b >= 0 ? (after[b] ?? '') : '' }]
  })
}

/** The parts a block of `diffLines` stands for; `next` is the block after it, which a removal may be replaced by. */
function blockParts(
  block: { value: string; added?: boolean; removed?: boolean },
  next?: { value: string; added?: boolean }
) {
  if (block.removed && next?.added) return replacement(block.value, next.value)
  if (block.removed) return [{ removed: block.value, added: '' }]
  if (block.added) return [{ removed: '', added: block.value }]
  return [block.value]
}

/** A text built up from common words and marked runs, with the marks that cover the runs. */
function weaver() {
  let text = ''
  const marks: DiffMark[] = []
  const put = (value: string, kind?: DiffMark['kind']) => {
    if (value === '') return
    const last = marks[marks.length - 1]
    if (kind && last?.kind === kind && last.to === text.length) last.to += value.length
    else if (kind) marks.push({ from: text.length, to: text.length + value.length, kind })
    text += value
  }
  const add = (part: string | Change) => {
    if (typeof part === 'string') return put(part)
    put(part.removed, 'removed')
    put(part.added, 'added')
  }
  return { add, view: (): DiffView => ({ text, marks }) }
}

/** Weaves `before` and `after` into one text: common words once, removed and added runs each marked. */
export function buildDiffView(before: string, after: string): DiffView {
  const woven = weaver()
  const blocks = diffLines(before, after)
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index]
    const next = blocks[index + 1]
    if (!block) continue
    blockParts(block, next).forEach(woven.add)
    if (block.removed && next?.added) index += 1
  }
  return woven.view()
}

/** `proposed` with the line break at its end made the one `base` has: a proposal never adds or drops it. */
export function keepEnding(base: string, proposed: string): string {
  return proposed.replace(TRAILING_BREAKS, TRAILING_BREAKS.exec(base)?.[0] ?? '')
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
