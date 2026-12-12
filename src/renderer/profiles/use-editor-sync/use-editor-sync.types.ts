import type { RefObject } from 'react'
import type { EditorView } from '@codemirror/view'
import type { MarkdownEditorProps } from '../markdown-editor/markdown-editor.types'

/** What keeps a created editor view in step with the component's props. */
export type EditorSyncOptions = Pick<
  MarkdownEditorProps,
  'value' | 'preview' | 'placeholderLine' | 'mode'
> & {
  view: RefObject<EditorView | null>
}
