import { EditorView } from '@codemirror/view'
import { useEffect, useRef } from 'react'
import { modeCompartment } from '../editor-state'
import { useStyles } from './markdown-editor.constants'
import { createEditorState, modeExtension, revealLine, syncEditor } from './markdown-editor.helpers'
import type { MarkdownEditorProps } from './markdown-editor.types'

/**
 * The profile's Markdown editor (CodeMirror 6): live view or source view, with a read-only preview for
 * a proposal or a merge that awaits an answer. It reports only edits the user makes.
 */
export function MarkdownEditor({
  value,
  onChange,
  mode,
  preview,
  placeholderLine,
  reveal,
  label
}: MarkdownEditorProps) {
  const styles = useStyles()
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const report = useRef(onChange)
  // Read once, when the editor is created; later changes reach it through the effects below.
  const initial = useRef({ text: preview?.text ?? value, mode, label })

  useEffect(() => {
    report.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!host.current) return undefined
    const created = new EditorView({
      state: createEditorState(initial.current.text, initial.current.mode, initial.current.label, (text) =>
        report.current(text)
      ),
      parent: host.current
    })
    view.current = created
    return () => {
      created.destroy()
      view.current = null
    }
  }, [])

  useEffect(() => {
    if (view.current) syncEditor(view.current, value, preview, placeholderLine)
  }, [value, preview, placeholderLine])

  useEffect(() => {
    view.current?.dispatch({ effects: modeCompartment.reconfigure(modeExtension(mode)) })
  }, [mode])

  useEffect(() => {
    if (view.current && reveal) revealLine(view.current, reveal.line)
  }, [reveal])

  return <div ref={host} className={styles.frame} />
}
