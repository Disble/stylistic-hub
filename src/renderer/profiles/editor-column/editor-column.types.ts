import type { MarkdownEditorProps } from '../markdown-editor'

/** What the editor column takes. */
export interface EditorColumnProps {
  /** A failure to show above the editor. */
  error: string | undefined
  /** An analysis' merge awaits the user's Keep both. */
  merging: boolean
  onKeepBoth: () => void
  /** The document has no stored profile yet. */
  fresh: boolean
  /** The profile is loaded; until then a spinner shows. */
  ready: boolean
  editor: MarkdownEditorProps
}
