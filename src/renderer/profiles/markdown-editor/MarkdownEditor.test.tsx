// @vitest-environment happy-dom
import { EditorView } from '@codemirror/view'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MarkdownEditor } from './MarkdownEditor'
import type { MarkdownEditorProps } from './markdown-editor.types'

afterEach(cleanup)

/** The Markdown editor over `props`, with the pieces a test rarely cares about filled in. */
function editor(props: Partial<MarkdownEditorProps> = {}) {
  return <MarkdownEditor value="# Title" onChange={() => undefined} mode="live" label="Profile" {...props} />
}

/** The CodeMirror view behind the rendered editor. */
function viewOf(container: HTMLElement): EditorView {
  const view = EditorView.findFromDOM(container.querySelector<HTMLElement>('.cm-editor')!)
  if (!view) throw new Error('no editor view')
  return view
}

describe('MarkdownEditor', () => {
  it('shows the text under an accessible name', () => {
    render(editor({ value: '## PATRONES VIVOS\n\n- 🔴 Coma de empalme' }))

    expect(screen.getByRole('textbox', { name: 'Profile' }).textContent).toContain('Coma de empalme')
  })

  it('reports what the user types, and nothing the props change', () => {
    const onChange = vi.fn()
    const { container, rerender } = render(editor({ onChange }))

    viewOf(container).dispatch({ changes: { from: 7, insert: '!' } })
    expect(onChange).toHaveBeenCalledWith('# Title!')

    rerender(editor({ onChange, value: 'replaced' }))
    expect(viewOf(container).state.doc.toString()).toBe('replaced')
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('hides the Markdown marks off the active line and shows them in source mode', () => {
    const { container, rerender } = render(editor({ value: '## Léxico\n\n- 🟡 Una regla' }))
    expect(container.querySelector('.cm-heading-2')?.textContent).toBe('Léxico')
    expect(container.querySelector('.cm-bullet')).not.toBeNull()

    rerender(editor({ value: '## Léxico\n\n- 🟡 Una regla', mode: 'source' }))
    expect(container.querySelector('.cm-lineNumbers')).not.toBeNull()
    expect(container.querySelector('.cm-heading-2')).toBeNull()
  })

  it('shows a preview read-only, with struck and added words and a tag on its lines', () => {
    const { container, rerender } = render(editor({ value: 'one\ntwo' }))

    rerender(
      editor({
        value: 'one\ntwo',
        preview: {
          text: 'one\ntwo three',
          marks: [{ from: 7, to: 13, kind: 'added' }],
          lines: [1],
          tag: 'Pi',
          tone: 'pi'
        }
      })
    )

    expect(container.querySelector('.cm-ins')?.textContent).toBe(' three')
    expect(container.querySelector('.cm-tag-pi')?.textContent).toBe('Pi')
    expect(container.querySelector('[contenteditable="false"]')).not.toBeNull()
    rerender(editor({ value: 'one\ntwo' }))
    expect(container.querySelector('.cm-tag')).toBeNull()
    expect(viewOf(container).state.doc.toString()).toBe('one\ntwo')
  })

  it('shows the hint on the empty line asked for until text is typed there', () => {
    const { container } = render(editor({ value: '## A\n\n### B\n\n', placeholderLine: 3 }))
    expect(container.querySelector('.cm-hint')?.textContent).toContain('Type a rule')

    viewOf(container).dispatch({ changes: { from: 12, insert: 'x' } })
    expect(container.querySelector('.cm-hint')).toBeNull()
  })

  it('asks the view to scroll to a line without failing', () => {
    const { rerender } = render(editor({ value: 'a\nb\nc' }))
    rerender(editor({ value: 'a\nb\nc', reveal: { line: 2, nonce: 1 } }))
  })
})
