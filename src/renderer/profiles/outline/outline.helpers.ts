import { ANY_HEADING, HEADING } from './outline.constants'
import type { OutlineItem } from './outline.types'

/** The heading as the index shows it: all-capital headings read as a sentence, the rest stay as written. */
function indexTitle(heading: string): string {
  const letters = heading.replace(/[^\p{L}]/gu, '')
  if (letters === '' || letters !== letters.toUpperCase()) return heading
  return heading.charAt(0) + heading.slice(1).toLowerCase()
}

/** The sections of a profile: its `##` and `###` headings, in order, each with the rules under it. */
export function extractOutline(markdown: string): OutlineItem[] {
  const items: OutlineItem[] = []
  let current: OutlineItem | undefined
  markdown.split('\n').forEach((text, line) => {
    const match = HEADING.exec(text)
    if (match) {
      const heading = match[2] ?? ''
      current = {
        id: `section-${line}`,
        heading,
        title: indexTitle(heading),
        level: match[1] === '##' ? 1 : 2,
        line,
        rules: 0
      }
      items.push(current)
    } else if (ANY_HEADING.test(text)) {
      current = undefined
    } else if (current && text.trim() !== '') {
      current.rules += 1
    }
  })
  return items
}

/** The section a zero-based line belongs to: the nearest heading above it. */
export function sectionAtLine(outline: OutlineItem[], line: number): OutlineItem | undefined {
  let found: OutlineItem | undefined
  for (const item of outline) if (item.line <= line) found = item
  return found
}

/**
 * The section the index marks while the zero-based `line` is at the top of the view: the deepest heading reached.
 * A `##` section is marked only while none of its `###` subsections has been reached, and the first subsection
 * counts as reached from its parent's heading on, because it starts right below it.
 */
export function spyTarget(outline: OutlineItem[], line: number): OutlineItem | undefined {
  const reached = sectionAtLine(outline, line) ?? outline[0]
  if (!reached || reached.level !== 1) return reached
  const next = outline[outline.indexOf(reached) + 1]
  return next?.level === 2 ? next : reached
}

/** The zero-based empty line where a first rule would go: under the first `###` heading, else under the first `##` heading. */
export function firstRuleLine(markdown: string): number | undefined {
  const lines = markdown.split('\n')
  for (const heading of [/^###\s/, /^##\s/]) {
    const at = lines.findIndex((text) => heading.test(text))
    if (at < 0) continue
    const empty = lines.findIndex((text, line) => line > at && text === '')
    if (empty >= 0 && lines.slice(at + 1, empty).every((text) => text === '')) return empty
  }
  return undefined
}
