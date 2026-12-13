import { EditorView } from '@codemirror/view'
import { useEffect, useRef, useState } from 'react'
import { REVEAL_QUIET_MS } from '../markdown-editor/markdown-editor.constants'
import {
  createEditorState,
  quoteAnchor,
  revealLine,
  topLine
} from '../markdown-editor/markdown-editor.helpers'
import type { QuoteAnchor } from '../markdown-editor/markdown-editor.types'
import type { EditorViewOptions, EditorViewState } from './use-editor-view.types'

/**
 * Creates the CodeMirror view once and tears it down with the component. The view reports the user's edits,
 * the line at its top as the user scrolls, and, for the selection, where "Ask Pi" goes.
 */
export function useEditorView({
  value,
  onChange,
  mode,
  preview,
  label,
  reveal,
  onQuote,
  onTopLine
}: EditorViewOptions): EditorViewState {
  const card = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const quiet = useRef(0)
  const latest = useRef({ onChange, onTopLine, removed: preview?.marks, quoting: onQuote !== undefined })
  const [anchor, setAnchor] = useState<QuoteAnchor>()
  // Read once, when the editor is created; later changes reach it through the sync effects.
  const initial = useRef({ text: preview?.text ?? value, mode, label })

  useEffect(() => {
    latest.current = { onChange, onTopLine, removed: preview?.marks, quoting: onQuote !== undefined }
  })

  useEffect(() => {
    if (!host.current) return undefined
    // The text the find bar selects as it steps through the matches is not a selection to ask about.
    const offer = (editor: EditorView) =>
      setAnchor(
        latest.current.quoting && card.current && !editor.dom.querySelector('.cm-find input:focus')
          ? quoteAnchor(editor, card.current.getBoundingClientRect(), latest.current.removed)
          : undefined
      )
    const created = new EditorView({
      state: createEditorState({
        ...initial.current,
        report: (text) => latest.current.onChange(text),
        selected: offer
      }),
      parent: host.current
    })
    let lastTop: number | undefined
    const onScroll = () => {
      offer(created)
      if (performance.now() < quiet.current) return
      const line = topLine(created)
      if (line === lastTop) return
      lastTop = line
      latest.current.onTopLine?.(line)
    }
    created.scrollDOM.addEventListener('scroll', onScroll, { passive: true })
    view.current = created
    return () => {
      created.scrollDOM.removeEventListener('scroll', onScroll)
      created.destroy()
      view.current = null
    }
  }, [])

  useEffect(() => {
    if (!view.current || !reveal) return
    // The scroll this causes is not the user's, so it is not read back for a moment.
    quiet.current = performance.now() + REVEAL_QUIET_MS
    revealLine(view.current, reveal.line)
  }, [reveal])

  return { view, card, host, anchor, setAnchor }
}
