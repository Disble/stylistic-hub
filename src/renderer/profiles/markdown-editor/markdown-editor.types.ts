import type { EditorPreview } from '../editor-state'

/** Asks the editor to scroll a line to the top; a new `nonce` asks again for the same line. */
export interface RevealRequest {
  line: number
  nonce: number
}

/** What the Markdown editor takes. */
export interface MarkdownEditorProps {
  /** The text being edited. */
  value: string
  onChange: (value: string) => void
  /** `live` renders the Markdown and shows its marks on the active line; `source` shows it raw with line numbers. */
  mode: 'live' | 'source'
  /** Shown read-only instead of `value` when set. */
  preview?: EditorPreview | undefined
  /** Zero-based empty line that shows the "type a rule" hint. */
  placeholderLine?: number | undefined
  reveal?: RevealRequest | undefined
  /** Accessible name of the editing area. */
  label: string
}
