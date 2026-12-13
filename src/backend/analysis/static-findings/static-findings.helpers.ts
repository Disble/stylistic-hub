import type { StaticFinding } from '../../ports/static-checker'
import { CONTEXT_WIDTHS } from './static-findings.constants'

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
