import { syntaxTree } from '@codemirror/language'
import type { EditorState, Range } from '@codemirror/state'
import { Decoration, type DecorationSet } from '@codemirror/view'
import { BulletWidget, PlaceholderWidget } from '../editor-widgets/editor-widgets'
import { HINT } from './live-preview.constants'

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

/**
 * The decorations of the live view: heading and rule lines styled, and the Markdown marks (`#`, `-`, `**`)
 * hidden or drawn as bullets on every line the selection does not touch.
 */
export function buildLiveDecorations(
  state: EditorState,
  focused: boolean,
  placeholderLine: number | null
): DecorationSet {
  const active = activeLines(state, focused)
  const ranges: Range<Decoration>[] = []
  const hide = (from: number, to: number) => {
    if (!active.has(state.doc.lineAt(from).number)) ranges.push(Decoration.replace({}).range(from, to))
  }

  syntaxTree(state).iterate({
    enter(node) {
      const heading = /^ATXHeading(\d)$/.exec(node.name)
      if (heading) {
        const level = Math.min(Number(heading[1]), 4)
        ranges.push(
          Decoration.line({ class: `cm-heading cm-heading-${level}` }).range(state.doc.lineAt(node.from).from)
        )
      } else if (node.name === 'HeaderMark') {
        hide(node.from, Math.min(node.to + 1, state.doc.lineAt(node.from).to))
      } else if (node.name === 'ListItem') {
        ranges.push(Decoration.line({ class: 'cm-rule' }).range(state.doc.lineAt(node.from).from))
      } else if (node.name === 'ListMark') {
        if (!active.has(state.doc.lineAt(node.from).number)) {
          ranges.push(Decoration.replace({ widget: new BulletWidget() }).range(node.from, node.to))
        }
      } else if (node.name === 'EmphasisMark' || node.name === 'CodeMark') {
        hide(node.from, node.to)
      }
    }
  })

  if (placeholderLine !== null && placeholderLine < state.doc.lines) {
    const line = state.doc.line(placeholderLine + 1)
    if (line.length === 0)
      ranges.push(Decoration.widget({ widget: new PlaceholderWidget(HINT), side: 1 }).range(line.from))
  }
  return Decoration.set(ranges, true)
}
