import type { Extension } from '@codemirror/state'
import { EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view'
import { placeholderField } from '../editor-state'
import { buildLiveDecorations } from './live-preview.helpers'

/**
 * The live view of a Markdown document: rendered headings and rules, with the Markdown marks appearing
 * on the line being edited. Written here because the maintained CodeMirror live-preview packages are
 * alpha, or ship a 24 MB bundle (Mermaid, KaTeX) and a fixed theme for a document that only has headings
 * and lists; this is the part of them the profile needs.
 */
export function livePreview(): Extension {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet

      constructor(view: EditorView) {
        this.decorations = buildLiveDecorations(view.state, view.hasFocus, view.state.field(placeholderField))
      }

      update(update: ViewUpdate) {
        if (
          update.docChanged ||
          update.selectionSet ||
          update.focusChanged ||
          update.transactions.length > 0
        ) {
          this.decorations = buildLiveDecorations(
            update.state,
            update.view.hasFocus,
            update.state.field(placeholderField)
          )
        }
      }
    },
    { decorations: (plugin) => plugin.decorations }
  )
}
