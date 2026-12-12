import { syntaxTree } from '@codemirror/language'
import type { Extension } from '@codemirror/state'
import { ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view'
import { buildSourceDecorations } from './source-preview.helpers'

/** Colours the Markdown of the source view; the text itself stays as written. */
export function sourcePreview(): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet

      constructor(view: EditorView) {
        this.decorations = buildSourceDecorations(view.state)
      }

      update(update: ViewUpdate) {
        // The text changed, or the parser has since read more of it.
        if (update.docChanged || syntaxTree(update.startState) !== syntaxTree(update.state))
          this.decorations = buildSourceDecorations(update.state)
      }
    },
    { decorations: (plugin) => plugin.decorations }
  )
}
