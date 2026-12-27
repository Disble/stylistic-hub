// @vitest-environment happy-dom
import { EditorView } from '@codemirror/view'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { ProfilesScreen } from './ProfilesScreen'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** The profile of the first document: two sections, a rule each. */
const MARKDOWN = `# Perfil estilístico del documento

## PATRONES VIVOS

### Puntuación

- 🔴 Acciones narrativas: poner su punto antes de la raya de cierre.

## CRITERIOS DE INTERVENCIÓN

- No explicitar sujetos.
`
/** When the first document's profile was written. */
const WRITTEN = '2026-12-10T09:00:00.000Z'
/** When an analysis wrote it again. */
const REWRITTEN = '2026-12-11T09:00:00.000Z'

/** A titled document with a stored profile. */
const HOUSE: ProfileDocument = {
  id: 'd1',
  title: 'La casa del río',
  genre: 'narrativa-literaria',
  profile: { markdown: MARKDOWN, updatedAt: WRITTEN }
}
/** A document that has no title and no profile yet. */
const NEW: ProfileDocument = {
  id: 'd2',
  title: null,
  genre: 'general',
  profile: {
    markdown: '# Perfil estilístico del documento\n\n## PATRONES VIVOS\n\n### Ortografía\n\n',
    updatedAt: null
  }
}

/** The editor's CodeMirror view. */
function editorView(): EditorView {
  const view = EditorView.findFromDOM(document.querySelector<HTMLElement>('.cm-editor')!)
  if (!view) throw new Error('no editor view')
  return view
}

/** Types `text` at the end of the editor, as the user would. */
function type(text: string): void {
  const view = editorView()
  act(() => view.dispatch({ changes: { from: view.state.doc.length, insert: text } }))
}

/** Shows the screen over a hub that has `documents`, with the given calls overridden. */
async function open(documents: ProfileDocument[], profiles: Partial<typeof window.hub.profiles> = {}) {
  const byId = new Map(documents.map((d) => [d.id, d]))
  window.hub = fakeHub({
    profiles: {
      list: async () => documents,
      get: async (id) => byId.get(id)!,
      ...profiles
    }
  })
  render(<ProfilesScreen />)
  await screen.findByRole('textbox', { name: 'Profile' })
}

/** A promise a test settles itself. */
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)))
  return { promise, resolve, reject }
}

describe('ProfilesScreen: documents', () => {
  it('shows the first document with its profile, a section index and the title or the genre and date', async () => {
    await open([HOUSE, NEW])

    const picker = screen.getByRole('combobox', { name: 'Document' })
    expect(
      within(picker)
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual([
      expect.stringMatching(/^La casa del río · Narrativa · updated /),
      'General · nothing learned yet'
    ])
    expect(screen.getByRole('textbox', { name: 'Profile' }).textContent).toContain('Acciones narrativas')
    const index = screen.getByRole('navigation', { name: 'Sections' })
    expect(
      within(index)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['Patrones vivos', 'Puntuación1', 'Criterios de intervención1'])
  })

  it('opens another document from the picker', async () => {
    await open([HOUSE, NEW])

    fireEvent.change(screen.getByRole('combobox', { name: 'Document' }), { target: { value: 'd2' } })

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Profile' }).textContent).toContain('Ortografía')
    )
  })

  it('renames the document in place and keeps the new title', async () => {
    const rename = vi.fn(async (id: string, title: string | null) => ({ ...HOUSE, id, title }))
    await open([HOUSE], { rename })

    fireEvent.click(screen.getByRole('button', { name: 'Rename document' }))
    const input = screen.getByRole('textbox', { name: 'Document title' })
    fireEvent.change(input, { target: { value: '  El río  ' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    await waitFor(() => expect(rename).toHaveBeenCalledWith('d1', 'El río'))
    expect((await screen.findByRole('combobox', { name: 'Document' })).textContent).toContain('El río')
  })

  it('clears the title when the name is emptied, and drops a rename on Escape', async () => {
    const rename = vi.fn(async (id: string, title: string | null) => ({ ...HOUSE, id, title }))
    await open([HOUSE], { rename })

    fireEvent.click(screen.getByRole('button', { name: 'Rename document' }))
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Document title' }), { key: 'Escape' })
    expect(rename).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Rename document' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Document title' }), { target: { value: '' } })
    fireEvent.blur(screen.getByRole('textbox', { name: 'Document title' }))
    await waitFor(() => expect(rename).toHaveBeenCalledWith('d1', null))
  })

  it('shows the reason when a rename is refused', async () => {
    await open([HOUSE], {
      rename: async () => {
        throw new Error('The server is not running')
      }
    })

    fireEvent.click(screen.getByRole('button', { name: 'Rename document' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Document title' }), { target: { value: 'Otro' } })
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Document title' }), { key: 'Enter' })

    expect((await screen.findByText('The server is not running')).textContent).toBe(
      'The server is not running'
    )
  })

  it('says so when the hub has no documents yet', async () => {
    window.hub = fakeHub()
    render(<ProfilesScreen />)

    expect(await screen.findByText(/No documents yet/)).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Profiles' })).toBeTruthy()
  })

  it('shows why the list could not load', async () => {
    window.hub = fakeHub({
      profiles: {
        list: async () => {
          throw new Error('The server is not running')
        }
      }
    })
    render(<ProfilesScreen />)

    expect(await screen.findByText('The server is not running')).toBeTruthy()
  })
})

describe('ProfilesScreen: editing', () => {
  it('flags unsaved changes, saves against the loaded update time and confirms, keeping what is typed meanwhile', async () => {
    let answer: () => void = () => undefined
    const answered = new Promise<void>((resolve) => (answer = resolve))
    const save = vi.fn(async (id: string, markdown: string) => {
      await answered
      return {
        status: 'saved' as const,
        document: { ...HOUSE, id, profile: { markdown, updatedAt: REWRITTEN } }
      }
    })
    await open([HOUSE], { save })
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.queryByText('Unsaved changes')).toBeNull()

    type('- 🟡 Vocativos: separar con comas.\n')
    expect(screen.getByText('Unsaved changes')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(save).toHaveBeenCalledWith('d1', `${MARKDOWN}- 🟡 Vocativos: separar con comas.\n`, WRITTEN)

    type('- Typed while saving.\n')
    await act(async () => answer())
    const both = `${MARKDOWN}- 🟡 Vocativos: separar con comas.\n- Typed while saving.\n`
    expect(editorView().state.doc.toString()).toBe(both)
    expect(screen.getByText('Unsaved changes')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Saved · used by the next analysis')).toBeTruthy()
    expect(save).toHaveBeenLastCalledWith('d1', both, REWRITTEN)
    expect(screen.queryByText('Unsaved changes')).toBeNull()
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
    // The picker shows the new update time.
    expect(
      within(screen.getByRole('combobox', { name: 'Document' })).getAllByRole('option')[0]?.textContent
    ).toContain('updated')
  })

  it('puts back the loaded text on Revert', async () => {
    await open([HOUSE])
    type('extra')

    fireEvent.click(screen.getByRole('button', { name: 'Revert' }))

    expect(editorView().state.doc.toString()).toBe(MARKDOWN)
    expect(screen.queryByText('Unsaved changes')).toBeNull()
  })

  it('shows why a save failed and keeps the edits', async () => {
    await open([HOUSE], {
      save: async () => {
        throw new Error('The server is not running')
      }
    })
    type('x')

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('The server is not running')).toBeTruthy()
    expect(screen.getByText('Unsaved changes')).toBeTruthy()
  })

  it('shows the profile raw, with line numbers, in Source', async () => {
    await open([HOUSE])

    fireEvent.click(screen.getByRole('button', { name: 'Source' }))

    expect(document.querySelector('.cm-lineNumbers')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Live' }))
    expect(document.querySelector('.cm-lineNumbers')).toBeNull()
  })

  it('scrolls to a section picked in the index without changing the text', async () => {
    await open([HOUSE])

    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', {
        name: /Criterios de intervención/
      })
    )

    expect(editorView().state.doc.toString()).toBe(MARKDOWN)
  })
})

describe('ProfilesScreen: Pi', () => {
  /** What Pi proposes for `HOUSE`: the dialogue rule fixed and the criterion rewritten. */
  const PROPOSED = MARKDOWN.replace('antes de', 'después de').replace(
    'No explicitar sujetos.',
    'Callar lo evidente.'
  )

  /** Asks Pi `request` through the composer. */
  function ask(request: string) {
    fireEvent.change(screen.getByRole('textbox', { name: 'Message to Pi' }), { target: { value: request } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  }

  it('offers suggestions that ask Pi with the profile as it is', async () => {
    const propose = vi.fn(async (_id: string, markdown: string) => ({ markdown, summary: '' }))
    await open([HOUSE], { propose })

    fireEvent.click(screen.getByRole('button', { name: 'Merge similar rules' }))

    await waitFor(() =>
      expect(propose).toHaveBeenCalledWith(
        'd1',
        MARKDOWN,
        expect.stringContaining('Merge the rules'),
        expect.any(Object)
      )
    )
    expect(await screen.findByText('I found nothing to change.')).toBeTruthy()
  })

  it('waits for Pi, marks its proposal in the text and index, and changes nothing until it is kept', async () => {
    const answer = deferred<{ markdown: string; summary: string }>()
    const propose = vi.fn(() => answer.promise)
    await open([HOUSE], { propose })

    ask('El punto va después de la raya de cierre.')
    expect(propose).toHaveBeenCalledWith(
      'd1',
      MARKDOWN,
      'El punto va después de la raya de cierre.',
      expect.any(Object)
    )
    expect(screen.getByText('Reading the profile…')).toBeTruthy()
    expect((screen.getByRole('textbox', { name: 'Message to Pi' }) as HTMLTextAreaElement).disabled).toBe(
      true
    )

    await act(async () => answer.resolve({ markdown: PROPOSED, summary: 'I fixed the dialogue rule.' }))

    expect(screen.getByText('I fixed the dialogue rule.')).toBeTruthy()
    expect(document.querySelector('.cm-del')?.textContent).toBe('antes')
    expect(document.querySelector('.cm-ins')?.textContent).toBe('después')
    expect(document.querySelector('.cm-tag-pi')?.textContent).toBe('Pi')
    expect(screen.getByText('Pi changed this section')).toBeTruthy()
    // The open proposal counts as unsaved in the header, as in the design; the text itself is untouched.
    expect(screen.queryByText('Unsaved changes')).not.toBeNull()
  })

  it('applies a kept proposal to the text, still unsaved, and says how many lines changed', async () => {
    const save = vi.fn()
    await open([HOUSE], { propose: async () => ({ markdown: PROPOSED, summary: 'Done.' }), save })
    ask('fix')
    await screen.findByRole('button', { name: 'Keep' })

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))

    expect(editorView().state.doc.toString()).toBe(PROPOSED)
    expect(screen.getByText('Unsaved changes')).toBeTruthy()
    expect(screen.getByText('Kept · 2 changes')).toBeTruthy()
    expect(save).not.toHaveBeenCalled()
    expect(document.querySelector('.cm-del')).toBeNull()
  })

  it('drops an undone proposal and leaves the text as it was', async () => {
    await open([HOUSE], { propose: async () => ({ markdown: PROPOSED, summary: 'Done.' }) })
    ask('fix')
    await screen.findByRole('button', { name: 'Undo' })

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

    expect(editorView().state.doc.toString()).toBe(MARKDOWN)
    expect(screen.queryByText('Unsaved changes')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull()
    // The conversation goes on: what was asked and answered stays.
    expect(screen.getByText('fix')).toBeTruthy()
    expect(screen.getByText('Done.')).toBeTruthy()
  })

  it('shows the message when Pi cannot answer', async () => {
    await open([HOUSE], {
      propose: async () => {
        throw new Error('No model is chosen. Pick one in Provider.')
      }
    })

    ask('fix')

    expect(await screen.findByText('No model is chosen. Pick one in Provider.')).toBeTruthy()
  })

  it('does not apply an answer to text the user edited while Pi was reading', async () => {
    const answer = deferred<{ markdown: string; summary: string }>()
    await open([HOUSE], { propose: () => answer.promise })
    ask('fix')

    type('mine')
    await act(async () => answer.resolve({ markdown: PROPOSED, summary: 'Done.' }))

    expect(screen.getByText('The profile changed while Pi was reading it. Ask again.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull()
  })

  it('ignores an empty message', async () => {
    const propose = vi.fn()
    await open([HOUSE], { propose })

    fireEvent.change(screen.getByRole('textbox', { name: 'Message to Pi' }), { target: { value: '   ' } })

    // Like the design's, the button keeps its look; it just does nothing for an empty message.
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(propose).not.toHaveBeenCalled()
  })

  it('counts an open proposal as an unsaved change: Save keeps it and saves the text as it is', async () => {
    const save = vi.fn(async (_id: string, markdown: string) => ({
      status: 'saved' as const,
      document: { ...HOUSE, profile: { markdown, updatedAt: REWRITTEN } }
    }))
    await open([HOUSE], { save, propose: async () => ({ markdown: PROPOSED, summary: 'Done.' }) })
    ask('fix')
    await screen.findByRole('button', { name: 'Keep' })
    expect(screen.getByText('Unsaved changes')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Revert' })).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(save).toHaveBeenCalledWith('d1', MARKDOWN, WRITTEN))
    expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy()
    expect(document.querySelector('.cm-del')?.textContent).toBe('antes')
  })

  it('undoes an open proposal on Revert', async () => {
    await open([HOUSE], { propose: async () => ({ markdown: PROPOSED, summary: 'Done.' }) })
    ask('fix')
    await screen.findByRole('button', { name: 'Keep' })
    fireEvent.click(screen.getByRole('button', { name: 'Revert' }))
    expect(document.querySelector('.cm-del')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull()
    expect(screen.queryByText('Unsaved changes')).toBeNull()
  })

  it('never adds or drops the trailing line break of the profile', async () => {
    await open([HOUSE], { propose: async () => ({ markdown: PROPOSED.trimEnd(), summary: 'Done.' }) })
    ask('fix')
    await screen.findByRole('button', { name: 'Keep' })
    // CodeMirror paints the preview after the button shows.
    await waitFor(() => expect(document.querySelectorAll('.cm-tag-pi')).toHaveLength(2))

    // The preview ends as the text does, and no line of its own carries a mark.
    expect(editorView().state.doc.toString().endsWith('.\n')).toBe(true)
    expect(editorView().state.doc.toString().endsWith('\n\n')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    expect(editorView().state.doc.toString()).toBe(PROPOSED)
  })

  it('finds nothing to change when Pi only changed how the text ends', async () => {
    await open([HOUSE], { propose: async (_id, markdown) => ({ markdown: `${markdown}\n\n`, summary: '' }) })

    ask('fix')

    expect(await screen.findByText('I found nothing to change.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull()
  })

  it('lets the user answer a proposal: the follow-up revises it and Keep applies the result', async () => {
    const PARTIAL = MARKDOWN.replace('antes de', 'después de')
    const propose = vi
      .fn()
      .mockResolvedValueOnce({ markdown: PROPOSED, summary: 'First try.' })
      .mockResolvedValueOnce({ markdown: PARTIAL, summary: 'Only the dialogue rule.' })
    await open([HOUSE], { propose })
    ask('fix')
    await screen.findByRole('button', { name: 'Keep' })
    expect((screen.getByRole('textbox', { name: 'Message to Pi' }) as HTMLTextAreaElement).disabled).toBe(
      false
    )

    ask('The first part, yes; the criterion, no.')

    // The follow-up carries the proposed text, not the one in the document, and what was said before it.
    expect(propose).toHaveBeenLastCalledWith(
      'd1',
      PROPOSED,
      expect.stringMatching(/User: fix\n.*First try\.[^]*\nThe first part, yes; the criterion, no\.$/),
      expect.any(Object)
    )
    expect(await screen.findByText('Only the dialogue rule.')).toBeTruthy()
    // The thread keeps both exchanges.
    expect(screen.getByText('fix')).toBeTruthy()
    expect(screen.getByText('First try.')).toBeTruthy()
    expect(screen.getByText('The first part, yes; the criterion, no.')).toBeTruthy()
    // The proposal is the new one, still marked against the text before Pi's first change.
    // The editor swaps its marks a moment after the reply shows.
    await waitFor(() => expect(document.querySelectorAll('.cm-tag-pi')).toHaveLength(1))
    expect(document.querySelector('.cm-del')?.textContent).toBe('antes')
    expect(editorView().state.doc.toString()).not.toContain('Callar')

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    expect(editorView().state.doc.toString()).toBe(PARTIAL)
    expect(screen.getByText('Kept · 1 change')).toBeTruthy()
  })

  it('keeps the proposal open, with Keep and Undo, when a follow-up fails or changes nothing', async () => {
    const propose = vi
      .fn()
      .mockResolvedValueOnce({ markdown: PROPOSED, summary: 'First try.' })
      .mockRejectedValueOnce(new Error('The model is busy.'))
      .mockImplementationOnce(async (_id: string, markdown: string) => ({
        markdown,
        summary: 'Nothing more.'
      }))
    await open([HOUSE], { propose })
    ask('fix')
    await screen.findByRole('button', { name: 'Keep' })

    ask('again')
    expect(await screen.findByText('The model is busy.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy()
    expect(document.querySelector('.cm-del')?.textContent).toBe('antes')

    ask('and now?')
    expect(await screen.findByText('Nothing more.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))
    expect(editorView().state.doc.toString()).toBe(PROPOSED)
    // The badge goes on the exchange that made the proposal; the last answer stays in the thread.
    expect(screen.getAllByText('First try.')).toHaveLength(1)
    expect(screen.getByText('Nothing more.')).toBeTruthy()
    expect(screen.getByText('Kept · 2 changes')).toBeTruthy()
  })

  it('drops the proposal when a follow-up brings the text back to what it was', async () => {
    const propose = vi
      .fn()
      .mockResolvedValueOnce({ markdown: PROPOSED, summary: 'First try.' })
      .mockImplementationOnce(async () => ({ markdown: MARKDOWN, summary: 'Back as it was.' }))
    await open([HOUSE], { propose })
    ask('fix')
    await screen.findByRole('button', { name: 'Keep' })

    ask('undo that')

    expect(await screen.findByText('Back as it was.')).toBeTruthy()
    // The editor drops the marks when it syncs, which can land just after the summary renders.
    await waitFor(() => expect(document.querySelector('.cm-del')).toBeNull())
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull()
  })

  it('only resets this conversation after confirmation and leaves kept edits unsaved', async () => {
    const propose = vi.fn(async () => ({ markdown: PROPOSED, summary: 'Adjusted the rule.' }))
    const save = vi.fn()
    await open([HOUSE], { propose, save })
    const trigger = () => screen.getByRole('button', { name: 'New chat' })
    ask('Fix the rule')
    expect(trigger().hasAttribute('disabled')).toBe(true)
    const keep = await screen.findByRole('button', { name: 'Keep' })
    expect(trigger().hasAttribute('disabled')).toBe(true)
    fireEvent.click(keep)
    fireEvent.click(trigger())
    const popover = await screen.findByRole('dialog', { name: 'Start a new chat?' })
    expect(
      within(popover)
        .getAllByRole('button')
        .map((button) => button.textContent)
    ).toEqual(['Cancel', 'New chat'])
    fireEvent.click(within(popover).getByRole('button', { name: 'Cancel' }))
    expect(screen.getByText('Fix the rule')).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(trigger())
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'New chat' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByText('Fix the rule')).toBeNull()
    expect(screen.queryByText('Adjusted the rule.')).toBeNull()
    expect(editorView().state.doc.toString()).toBe(PROPOSED)
    expect(screen.getByText('Unsaved changes')).toBeTruthy()
    expect(save).not.toHaveBeenCalled()
    ask('Start over')
    expect(propose).toHaveBeenLastCalledWith('d1', PROPOSED, 'Start over', expect.any(Object))
    await screen.findByText('Adjusted the rule.')
  })

  it('keeps the chat but does not offer a proposal against different text after returning', async () => {
    const get = vi
      .fn()
      .mockResolvedValueOnce(HOUSE)
      .mockResolvedValueOnce(NEW)
      .mockResolvedValueOnce({
        ...HOUSE,
        profile: { markdown: '# Revised externally', updatedAt: REWRITTEN }
      })
    const propose = vi.fn<typeof window.hub.profiles.propose>(async () => ({
      markdown: PROPOSED,
      summary: 'A change.'
    }))
    await open([HOUSE, NEW], { get, propose })
    ask('Make the change')
    await screen.findByRole('button', { name: 'Keep' })
    fireEvent.change(screen.getByRole('combobox', { name: 'Document' }), { target: { value: 'd2' } })
    await screen.findByRole('textbox', { name: 'Profile' })
    fireEvent.change(screen.getByRole('combobox', { name: 'Document' }), { target: { value: 'd1' } })
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Profile' }).textContent).toContain('Revised externally')
    )
    expect(screen.getByText('Make the change')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull()
    expect(screen.getByText('A change.')).toBeTruthy()
    ask('Explain it')
    expect(propose.mock.calls[1]?.[1]).toBe('# Revised externally')
    expect(propose.mock.calls[1]?.[2]).toContain('A change.')
    await screen.findByRole('button', { name: 'Keep' })
  })
})
