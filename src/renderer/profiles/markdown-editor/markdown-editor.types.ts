import type { EditorView } from '@codemirror/view'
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
  /** A note shown inside the editor's frame, above the text. */
  note?: string | undefined
  /** When set, selecting text offers "Ask Pi", and choosing it calls this with the selected text. */
  onQuote?: ((text: string) => void) | undefined
  /** Called with the zero-based line at the top of the editor each time it changes while the user scrolls. */
  onTopLine?: ((line: number) => void) | undefined
}

/** Where the "Ask Pi" action goes and what it quotes. */
export interface QuoteAnchor {
  text: string
  /** Offsets from the editor's top left corner, in px. */
  x: number
  y: number
}

/** What a new editor state is made from. */
export interface EditorStateOptions {
  text: string
  mode: 'live' | 'source'
  label: string
  /** Called with the text after each edit the user makes. */
  report: (text: string) => void
  /** Called after each change of the selection, the scroll position or the layout. */
  selected: (view: EditorView) => void
}
