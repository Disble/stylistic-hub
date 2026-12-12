import { syntaxTree } from '@codemirror/language'
import type { EditorState, Range } from '@codemirror/state'
import { Decoration, type DecorationSet } from '@codemirror/view'

/** The decorations of the source view: headings in bold, and the Markdown marks (`#`, `-`) in grey. */
export function buildSourceDecorations(state: EditorState): DecorationSet {
  const ranges: Range<Decoration>[] = []
  syntaxTree(state).iterate({
    enter(node) {
      if (/^ATXHeading\d$/.test(node.name))
        ranges.push(Decoration.line({ class: 'cm-src-heading' }).range(state.doc.lineAt(node.from).from))
      else if (node.name === 'HeaderMark' || node.name === 'ListMark')
        ranges.push(Decoration.mark({ class: 'cm-src-mark' }).range(node.from, node.to))
    }
  })
  return Decoration.set(ranges, true)
}
