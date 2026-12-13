import type { StaticFinding } from '../../ports/static-checker'
import { CONTEXT_WIDTHS } from './static-findings.constants'

/**
 * Keeps findings in priority order and drops any that shares a character with one already kept,
 * then sorts them by start. It mirrors `withoutOverlaps` of the `stylistic-lint` package, which is
 * not exported; unlike it, it also drops a finding that is empty or lies outside the text, which
 * no placement can use.
 */
export function withoutOverlaps<T extends StaticFinding>(length: number, findings: readonly T[]): T[] {
  const taken = new Uint8Array(length)
  const kept: T[] = []
  for (const finding of findings) {
    if (finding.start < 0 || finding.end > length || finding.start >= finding.end) continue
    if (taken.subarray(finding.start, finding.end).includes(1)) continue
    taken.fill(1, finding.start, finding.end)
    kept.push(finding)
  }
  // Kept findings never overlap and are not empty, so no two share a start.
  return kept.sort((a, b) => a.start - b.start)
}

/** Whether `part` occurs exactly once in `text`. */
function occursOnce(part: string, text: string): boolean {
  const first = text.indexOf(part)
  return first >= 0 && text.indexOf(part, first + 1) < 0
}

/**
 * The smallest stretch of the finding's own line around it that placement can locate: the stretch
 * occurs once in the text and the flagged text once inside it. Null when no such stretch exists, for
 * instance when the same words repeat on the whole line.
 */
export function contextOf(text: string, finding: StaticFinding): string | null {
  const lineStart = text.lastIndexOf('\n', finding.start - 1) + 1
  const newline = text.indexOf('\n', finding.end)
  const lineEnd = newline < 0 ? text.length : newline
  for (const width of CONTEXT_WIDTHS) {
    for (const [before, after] of [
      [width, width],
      [width, 0],
      [0, width]
    ] as const) {
      const context = text.slice(
        Math.max(lineStart, finding.start - before),
        Math.min(lineEnd, finding.end + after)
      )
      if (occursOnce(context, text) && occursOnce(finding.text, context)) return context
    }
  }
  return null
}
