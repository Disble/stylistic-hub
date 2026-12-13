// @vitest-environment happy-dom
import { EditorView } from '@codemirror/view'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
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
    expect(container.querySelector('.cm-sev-amber')).not.toBeNull()
    expect(container.querySelector('.cm-rule')?.textContent).toBe('Una regla')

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

  it('colours the source view and keeps colouring it as the text changes', () => {
    const { container } = render(editor({ value: '## Léxico\n\n- Una regla', mode: 'source' }))
    expect(container.querySelector('.cm-src-heading')).not.toBeNull()

    viewOf(container).dispatch({ changes: { from: 0, insert: '### ' } })
    expect(container.querySelector('.cm-src-heading')?.textContent).toBe('### ## Léxico')

    viewOf(container).dispatch({ selection: { anchor: 2 } })
    expect(container.querySelector('.cm-src-heading')).not.toBeNull()
  })

  describe('the line at the top', () => {
    /** Lets the view report line `line` (zero-based) as the one at the top, then scrolls it. */
    function scrollTo(container: HTMLElement, line: number): void {
      const view = viewOf(container)
      vi.spyOn(view, 'lineBlockAtHeight').mockReturnValue({
        from: view.state.doc.line(line + 1).from
      } as ReturnType<EditorView['lineBlockAtHeight']>)
      act(() => void view.scrollDOM.dispatchEvent(new Event('scroll')))
    }

    it('is reported when the user scrolls, once for each change', () => {
      const onTopLine = vi.fn()
      const { container } = render(editor({ value: 'a\nb\nc', onTopLine }))

      scrollTo(container, 2)
      scrollTo(container, 2)
      scrollTo(container, 1)

      expect(onTopLine.mock.calls).toEqual([[2], [1]])
    })

    it('is not read back for a moment after a section was picked, which scrolled the text itself', () => {
      const onTopLine = vi.fn()
      const { container, rerender } = render(editor({ value: 'a\nb\nc', onTopLine }))

      rerender(editor({ value: 'a\nb\nc', onTopLine, reveal: { line: 2, nonce: 1 } }))
      scrollTo(container, 1)

      expect(onTopLine).not.toHaveBeenCalled()
    })
  })

  describe('quoting', () => {
    /** Selects `from`..`to` of the editor's text. */
    function select(container: HTMLElement, from: number, to: number): void {
      act(() => viewOf(container).dispatch({ selection: { anchor: from, head: to } }))
    }

    it('offers the selected text, trimmed, and hands it over when chosen', () => {
      const onQuote = vi.fn()
      const { container } = render(editor({ value: 'one two three', onQuote }))

      select(container, 3, 8)
      fireEvent.click(screen.getByRole('button', { name: 'Ask Pi' }))

      expect(onQuote).toHaveBeenCalledWith('two')
      expect(screen.queryByRole('button', { name: 'Ask Pi' })).toBeNull()
    })

    it('offers nothing when no one takes the quote', () => {
      const { container } = render(editor({ value: 'one two three' }))

      select(container, 3, 8)

      expect(screen.queryByRole('button', { name: 'Ask Pi' })).toBeNull()
    })

    it('does not take the focus from the editor when pressed', () => {
      const { container } = render(editor({ value: 'one two three', onQuote: vi.fn() }))
      select(container, 0, 3)

      expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Ask Pi' }))).toBe(false)
    })

    it('leaves out the words a preview removes: they are not part of the text it offers', () => {
      const onQuote = vi.fn()
      const preview = {
        text: 'poner antes después de',
        marks: [{ from: 6, to: 11, kind: 'removed' as const }],
        lines: [0],
        tag: 'Pi',
        tone: 'pi' as const
      }
      const { container } = render(editor({ value: 'poner antes de', preview, onQuote }))

      select(container, 0, 22)
      fireEvent.click(screen.getByRole('button', { name: 'Ask Pi' }))

      expect(onQuote).toHaveBeenCalledWith('poner después de')
    })

    it('puts the offer above the end of the selection, or below it near the top, and drops it out of sight', () => {
      const { container } = render(editor({ value: 'one two three', onQuote: vi.fn() }))
      const view = viewOf(container)
      const card = container.firstElementChild as HTMLElement
      vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 100, bottom: 500 } as DOMRect)
      const coords = vi.spyOn(view, 'coordsAtPos')
      const offer = () => screen.getByRole('button', { name: 'Ask Pi' }) as HTMLElement

      coords.mockReturnValue({ left: 180, right: 190, top: 300, bottom: 322 })
      select(container, 0, 3)
      expect([offer().style.left, offer().style.top]).toEqual(['80px', '164px'])

      coords.mockReturnValue({ left: 110, right: 120, top: 110, bottom: 132 })
      select(container, 0, 4)
      expect([offer().style.left, offer().style.top]).toEqual(['10px', '40px'])

      coords.mockReturnValue({ left: 110, right: 120, top: 900, bottom: 922 })
      select(container, 0, 5)
      expect(screen.queryByRole('button', { name: 'Ask Pi' })).toBeNull()
    })
  })
})
