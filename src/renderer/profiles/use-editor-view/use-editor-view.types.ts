import type { EditorView } from '@codemirror/view'
import type { RefObject } from 'react'
import type { MarkdownEditorProps, QuoteAnchor } from '../markdown-editor/markdown-editor.types'

/** What the editor view is created from, and the callbacks it reports to. */
export type EditorViewOptions = Pick<
  MarkdownEditorProps,
  'value' | 'onChange' | 'mode' | 'preview' | 'label' | 'reveal' | 'onQuote' | 'onTopLine'
>

/** The editor view and what hangs off it: the elements it lives in and the offer to quote. */
export interface EditorViewState {
  /** The view: created by the first effect of the component, so set whenever a later effect runs. */
  view: RefObject<EditorView | null>
  card: RefObject<HTMLDivElement | null>
  host: RefObject<HTMLDivElement | null>
  anchor: QuoteAnchor | undefined
  setAnchor: (anchor: QuoteAnchor | undefined) => void
}
