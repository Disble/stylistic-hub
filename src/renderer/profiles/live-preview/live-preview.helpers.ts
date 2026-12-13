import { syntaxTree } from '@codemirror/language'
import type { EditorState, Range } from '@codemirror/state'
import { Decoration, type DecorationSet } from '@codemirror/view'
import { PlaceholderWidget } from '../editor-widgets/editor-widgets'
import {
  HEADING_LEVEL,
  HEADING_PREFIX,
  HINT,
  MARGINS,
  MODE_CLASS,
  RULE_PREFIX,
  SEVERITIES,
  type LineKind,
  type LineMode
} from './live-preview.constants'

/** The line numbers (1-based, as CodeMirror counts) the selection touches; none while the editor is not focused. */
function activeLines(state: EditorState, focused: boolean): Set<number> {
  const lines = new Set<number>()
  if (!focused) return lines
  for (const range of state.selection.ranges) {
    for (let n = state.doc.lineAt(range.from).number; n <= state.doc.lineAt(range.to).number; n += 1)
      lines.add(n)
  }
  return lines
}

/** The kind of a heading by its level digit: the title, a section or a subsection. */
function headingKind(level: string | undefined): LineKind {
  if (level === '1') return 'title'
  return level === '2' ? 'section' : 'sub'
}

/** What each line of the document is, by 1-based line number, and the inline marks (`**`, backticks) of each line. */
function readSyntax(state: EditorState): { kinds: Map<number, LineKind>; marks: Range<Decoration>[][] } {
  const kinds = new Map<number, LineKind>()
  const marks: Range<Decoration>[][] = []
  syntaxTree(state).iterate({
    enter(node) {
      const number = state.doc.lineAt(node.from).number
      const heading = /^ATXHeading(\d)$/.exec(node.name)
      if (heading) kinds.set(number, headingKind(heading[1]))
      else if (node.name === 'ListItem') kinds.set(number, 'rule')
      else if (node.name === 'EmphasisMark' || node.name === 'CodeMark')
        (marks[number] ??= []).push(Decoration.replace({}).range(node.from, node.to))
    }
  })
  return { kinds, marks }
}

/** The part of a line that is Markdown syntax rather than text: a heading's `#`s, or a rule's `- ` and emoji. */
function syntaxPrefix(kind: LineKind, text: string): RegExpExecArray | null {
  if (kind === 'rule') return RULE_PREFIX.exec(text)
  return HEADING_LEVEL[kind] ? HEADING_PREFIX.exec(text) : null
}

/** The classes that say what a line is. */
function kindClass(kind: LineKind): string {
  if (kind === 'rule') return 'cm-rule'
  const level = HEADING_LEVEL[kind]
  return level ? `cm-heading cm-heading-${level}` : ''
}

/** The class that gives a rule at rest its severity dot. */
function severityClass(prefix: RegExpExecArray | null): string {
  return `cm-sev-${SEVERITIES[prefix?.[1] ?? ''] ?? 'none'}`
}

/** The classes of a line: what it is, and how it shows. */
function lineClasses(kind: LineKind, mode: LineMode, prefix: RegExpExecArray | null): string[] {
  const severity = mode === 'rest' && kind === 'rule' ? severityClass(prefix) : ''
  return [kindClass(kind), MODE_CLASS[mode], severity].filter(Boolean)
}

/** The marks and hidden ranges inside a line: its raw prefix while edited, its hidden syntax at rest. */
function lineInner(
  mode: LineMode,
  line: { from: number },
  prefix: RegExpExecArray | null,
  inline: Range<Decoration>[]
): Range<Decoration>[] {
  if (mode === 'hint')
    return [Decoration.widget({ widget: new PlaceholderWidget(HINT), side: 1 }).range(line.from)]
  if (!prefix) return mode === 'rest' ? inline : []
  const end = line.from + prefix[0].length
  if (mode === 'editing') return [Decoration.mark({ class: 'cm-raw-mark' }).range(line.from, end)]
  return [Decoration.replace({}).range(line.from, end), ...inline]
}

/** The space above a line: the larger of the margin below the line before it and the margin above this one. */
function gapAbove(previous: LineKind | undefined, kind: LineKind): number {
  return previous ? Math.max(MARGINS[previous].bottom, MARGINS[kind].top) : MARGINS[kind].top
}

/** How a line shows, from whether the cursor is on it and whether it holds the hint. */
function modeOf(editing: boolean, hint: boolean): LineMode {
  if (hint) return 'hint'
  return editing ? 'editing' : 'rest'
}

/**
 * The decorations of the live view. Headings and rules are styled and spaced as the design has them: a rule
 * shows only its severity dot (the `- ` and the emoji are hidden), blank lines take no room, and the line
 * the cursor is on shows its raw Markdown inside the editing frame.
 */
export function buildLiveDecorations(
  state: EditorState,
  focused: boolean,
  placeholderLine: number | null
): DecorationSet {
  const active = activeLines(state, focused)
  const { kinds, marks } = readSyntax(state)
  const ranges: Range<Decoration>[] = []
  let previous: LineKind | undefined

  for (let number = 1; number <= state.doc.lines; number += 1) {
    const line = state.doc.line(number)
    const mode = modeOf(active.has(number), placeholderLine === number - 1 && line.length === 0)
    if (line.length === 0 && mode === 'rest') {
      ranges.push(Decoration.line({ class: 'cm-blank' }).range(line.from))
      continue
    }
    const kind: LineKind = mode === 'hint' ? 'rule' : (kinds.get(number) ?? 'text')
    const prefix = syntaxPrefix(kind, line.text)
    const style = `--cm-gap: ${gapAbove(previous, kind)}px`
    previous = kind
    ranges.push(
      Decoration.line({ class: lineClasses(kind, mode, prefix).join(' '), attributes: { style } }).range(
        line.from
      ),
      ...lineInner(mode, line, prefix, marks[number] ?? [])
    )
  }
  return Decoration.set(ranges, true)
}
