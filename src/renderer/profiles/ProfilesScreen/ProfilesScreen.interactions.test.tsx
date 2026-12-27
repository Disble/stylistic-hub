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

/** Types `text` at the end of the editor, as the user would. */
function type(text: string): void {
  const view = editorView()
  act(() => view.dispatch({ changes: { from: view.state.doc.length, insert: text } }))
}

/** Selects the first occurrence of `text` in the editor, as the user would with the mouse. */
function select(text: string): void {
  const view = editorView()
  const from = view.state.doc.toString().indexOf(text)
  act(() => view.dispatch({ selection: { anchor: from, head: from + text.length } }))
}

describe('ProfilesScreen: the composer', () => {
  /** The message box. */
  function box(): HTMLTextAreaElement {
    return screen.getByRole('textbox', { name: 'Message to Pi' }) as HTMLTextAreaElement
  }

  it('is a text area that sends on Enter and breaks the line on Shift+Enter', async () => {
    const propose = vi.fn(async (_id: string, markdown: string) => ({ markdown, summary: '' }))
    await open([HOUSE], { propose })
    expect(box().tagName).toBe('TEXTAREA')
    fireEvent.change(box(), { target: { value: 'uno\ndos' } })

    // Shift+Enter is left to the browser, which breaks the line.
    expect(fireEvent.keyDown(box(), { key: 'Enter', shiftKey: true })).toBe(true)
    expect(propose).not.toHaveBeenCalled()

    expect(fireEvent.keyDown(box(), { key: 'Enter' })).toBe(false)
    expect(propose).toHaveBeenCalledWith('d1', MARKDOWN, 'uno\ndos', expect.any(Object))
    expect(box().value).toBe('')
  })

  it('does not send on Enter while the message is empty', async () => {
    const propose = vi.fn()
    await open([HOUSE], { propose })

    fireEvent.change(box(), { target: { value: '  ' } })
    fireEvent.keyDown(box(), { key: 'Enter' })

    expect(propose).not.toHaveBeenCalled()
  })

  it('grows with its text up to eight lines, then scrolls', async () => {
    await open([HOUSE])
    const height = vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get')

    height.mockReturnValue(60)
    fireEvent.change(box(), { target: { value: 'a\nb\nc' } })
    expect(box().style.height).toBe('60px')
    expect(box().style.overflowY).toBe('hidden')

    height.mockReturnValue(400)
    fireEvent.change(box(), { target: { value: 'a\nb\nc\nd\ne\nf\ng\nh\ni\nj' } })
    expect(box().style.height).toBe('172px')
    expect(box().style.overflowY).toBe('auto')
    height.mockRestore()
  })
})

describe('ProfilesScreen: quoting the text to Pi', () => {
  /** The message box. */
  function box(): HTMLTextAreaElement {
    return screen.getByRole('textbox', { name: 'Message to Pi' }) as HTMLTextAreaElement
  }

  it('offers "Ask Pi" on a selection only, and nothing on an empty one', async () => {
    await open([HOUSE])
    expect(screen.queryByRole('button', { name: 'Ask Pi' })).toBeNull()

    select('Acciones narrativas')
    expect(screen.getByRole('button', { name: 'Ask Pi' })).toBeTruthy()

    const view = editorView()
    act(() => view.dispatch({ selection: { anchor: 3 } }))
    expect(screen.queryByRole('button', { name: 'Ask Pi' })).toBeNull()
  })

  it('puts the selection above the message box, removable, and sends it with the next message', async () => {
    const propose = vi.fn(async (_id: string, markdown: string) => ({ markdown, summary: '' }))
    await open([HOUSE], { propose })
    select('Acciones narrativas')

    fireEvent.click(screen.getByRole('button', { name: 'Ask Pi' }))

    expect(screen.getByText('Acciones narrativas')).toBeTruthy()
    expect(document.activeElement).toBe(box())
    expect(screen.queryByRole('button', { name: 'Ask Pi' })).toBeNull()

    fireEvent.change(box(), { target: { value: '¿Por qué esta regla?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(propose).toHaveBeenCalledWith(
      'd1',
      MARKDOWN,
      'About this part of the profile: «Acciones narrativas»\n\n¿Por qué esta regla?',
      expect.any(Object)
    )
    // The thread shows the quote with the message, and the box has let go of it.
    expect(screen.getByText('Acciones narrativas').tagName).toBe('BLOCKQUOTE')
    expect(screen.getByText(/¿Por qué esta regla\?/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove quote' })).toBeNull()
  })

  it('lets the user take the quote back out before sending', async () => {
    const propose = vi.fn(async (_id: string, markdown: string) => ({ markdown, summary: '' }))
    await open([HOUSE], { propose })
    select('Acciones narrativas')
    fireEvent.click(screen.getByRole('button', { name: 'Ask Pi' }))

    fireEvent.click(screen.getByRole('button', { name: 'Remove quote' }))
    fireEvent.change(box(), { target: { value: 'Hola' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(screen.queryByText('Acciones narrativas')).toBeNull()
    expect(propose).toHaveBeenCalledWith('d1', MARKDOWN, 'Hola', expect.any(Object))
  })

  it('drops the offer when focus moves to the message box', async () => {
    await open([HOUSE])
    select('Acciones narrativas')

    fireEvent.blur(screen.getByRole('textbox', { name: 'Profile' }), { relatedTarget: box() })

    expect(screen.queryByRole('button', { name: 'Ask Pi' })).toBeNull()
  })
})

describe('ProfilesScreen: the view switch and the section index', () => {
  /** The index entries that say they are the current section. */
  function current(): (string | null)[] {
    return within(screen.getByRole('navigation', { name: 'Sections' }))
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-current') === 'location')
      .map((b) => b.textContent)
  }

  it('is one group of two buttons, and the pressed one is the view in use', async () => {
    await open([HOUSE])
    const group = screen.getByRole('group', { name: 'Editor view' })
    const live = within(group).getByRole('button', { name: 'Live' })
    const source = within(group).getByRole('button', { name: 'Source' })
    expect([live.getAttribute('aria-pressed'), source.getAttribute('aria-pressed')]).toEqual([
      'true',
      'false'
    ])

    fireEvent.click(source)

    expect([live.getAttribute('aria-pressed'), source.getAttribute('aria-pressed')]).toEqual([
      'false',
      'true'
    ])
  })

  it('marks the subsection under the top of the text, then the section picked', async () => {
    await open([HOUSE])
    expect(current()).toEqual(['Puntuación1'])

    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Sections' })).getByRole('button', { name: /Criterios/ })
    )

    expect(current()).toEqual(['Criterios de intervención1'])
  })

  it('follows the editor as it scrolls', async () => {
    await open([HOUSE])
    const view = editorView()
    // Line 9 holds "## CRITERIOS DE INTERVENCIÓN"; the layout is not measured here, so the view is told what is on top.
    const top = vi
      .spyOn(view, 'lineBlockAtHeight')
      .mockReturnValue({ from: view.state.doc.line(9).from } as ReturnType<EditorView['lineBlockAtHeight']>)

    act(() => void view.scrollDOM.dispatchEvent(new Event('scroll')))

    expect(current()).toEqual(['Criterios de intervención1'])
    top.mockRestore()
  })

  it('shows the count of each section that holds rules, even none, and none for one that holds sections', async () => {
    await open([NEW])

    expect(
      within(screen.getByRole('navigation', { name: 'Sections' }))
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual(['Patrones vivos', 'Ortografía0'])
  })
})

describe('ProfilesScreen: a profile with nothing learned yet', () => {
  it('shows the note, the template with its hint, and invites Pi to draft the first rules', async () => {
    await open([NEW])

    expect(
      screen.getByText(
        /This document has no profile yet\. The hub writes one after its first analysis in Word\./
      )
    ).toBeTruthy()
    expect(screen.getByText(/Nothing is saved until you press Save\./)).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Profile' }).textContent).toContain(
      '### Ortografía'.replace('### ', '')
    )
    expect(document.querySelector('.cm-hint')?.textContent).toContain('Type a rule')
    expect(screen.getByText(/Tell Pi how you write/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Find contradictions' })).toBeNull()
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('drops the note once the first save wrote the profile', async () => {
    await open([NEW], {
      save: async (id, markdown) => ({
        status: 'saved',
        document: { ...NEW, id, profile: { markdown, updatedAt: REWRITTEN } }
      })
    })
    type('Vocativos')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await screen.findByText('Saved · used by the next analysis')
    expect(screen.queryByText(/This document has no profile yet/)).toBeNull()
  })
})

/** A promise a conflict test can resolve after a newer response. */
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => (resolve = done))
  return { promise, resolve }
}

describe('ProfilesScreen: an analysis writes while the user edits', () => {
  /** The profile after an analysis added a rule to Gramática. */
  const ANALYZED = MARKDOWN.replace(
    '## CRITERIOS',
    '### Gramática\n\n- 🔴 Leísmo: usar «lo» como complemento directo.\n\n## CRITERIOS'
  )
  /** The document as the API then returns it. */
  const REWRITTEN_DOC: ProfileDocument = { ...HOUSE, profile: { markdown: ANALYZED, updatedAt: REWRITTEN } }

  it('marks the analysis lines when a save is refused, and Keep both merges and rebases', async () => {
    const save = vi
      .fn()
      .mockResolvedValueOnce({ status: 'conflict', current: REWRITTEN_DOC })
      .mockImplementation(async (id: string, markdown: string) => ({
        status: 'saved',
        document: { ...HOUSE, id, profile: { markdown, updatedAt: '2026-12-11T10:00:00.000Z' } }
      }))
    await open([HOUSE], { save })
    type('- 🟡 Vocativos.\n')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText(
        'An analysis updated this profile while you were editing. Your changes are still here; the new rule is marked in blue.'
      )
    ).toBeTruthy()
    // CodeMirror paints the mark after the banner shows.
    await waitFor(() =>
      expect(document.querySelector('.cm-tag-analysis')?.textContent).toBe('Changed by the analysis')
    )
    expect(screen.getByText('Changed since you opened it')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Keep both' }))

    const text = editorView().state.doc.toString()
    expect(text).toContain('Leísmo')
    expect(text).toContain('Vocativos')
    expect(screen.queryByText(/An analysis updated this profile/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(save).toHaveBeenLastCalledWith('d1', text, REWRITTEN))
  })

  it('finds an analysis on window focus while there are unsaved edits', async () => {
    let stored = HOUSE
    await open([HOUSE], { get: async () => stored })
    type('mine')

    stored = REWRITTEN_DOC
    act(() => void window.dispatchEvent(new Event('focus')))

    expect(await screen.findByRole('button', { name: 'Keep both' })).toBeTruthy()
  })

  it('finds an analysis every 30 seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let stored = HOUSE
    await open([HOUSE], { get: async () => stored })
    type('mine')

    stored = REWRITTEN_DOC
    await act(async () => void (await vi.advanceTimersByTimeAsync(30_000)))

    expect(await screen.findByRole('button', { name: 'Keep both' })).toBeTruthy()
  })

  it('reloads the new text when there are no unsaved edits', async () => {
    let stored = HOUSE
    await open([HOUSE], { get: async () => stored })

    stored = REWRITTEN_DOC
    act(() => void window.dispatchEvent(new Event('focus')))

    await waitFor(() => expect(editorView().state.doc.toString()).toBe(ANALYZED))
    expect(screen.queryByRole('button', { name: 'Keep both' })).toBeNull()
    expect(screen.queryByText('Unsaved changes')).toBeNull()
  })

  it('keeps the saved text when a check that read the profile before the save answers after it', async () => {
    const late = deferred<ProfileDocument>()
    const get = vi.fn().mockResolvedValueOnce(HOUSE).mockReturnValueOnce(late.promise)
    const save = vi.fn(async (_id: string, markdown: string) => ({
      status: 'saved' as const,
      document: { ...HOUSE, profile: { markdown, updatedAt: REWRITTEN } }
    }))
    await open([HOUSE], { get, save })
    type('- Mine.\n')
    act(() => void window.dispatchEvent(new Event('focus')))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('Saved · used by the next analysis')

    await act(async () => late.resolve(HOUSE))

    expect(get).toHaveBeenCalledTimes(2)
    expect(editorView().state.doc.toString()).toBe(`${MARKDOWN}- Mine.\n`)
    expect(screen.queryByText('Unsaved changes')).toBeNull()
  })

  it('offers no merge with an older text when a late check answers over edits made after a save', async () => {
    const late = deferred<ProfileDocument>()
    const get = vi.fn().mockResolvedValueOnce(HOUSE).mockReturnValueOnce(late.promise)
    const save = vi.fn(async (_id: string, markdown: string) => ({
      status: 'saved' as const,
      document: { ...HOUSE, profile: { markdown, updatedAt: REWRITTEN } }
    }))
    await open([HOUSE], { get, save })
    type('- Mine.\n')
    act(() => void window.dispatchEvent(new Event('focus')))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('Saved · used by the next analysis')
    type('- More.\n')

    await act(async () => late.resolve(HOUSE))

    expect(screen.queryByRole('button', { name: 'Keep both' })).toBeNull()
    expect(editorView().state.doc.toString()).toBe(`${MARKDOWN}- Mine.\n- More.\n`)
  })

  it('keeps the newest version found when two checks answer out of order', async () => {
    const first = deferred<ProfileDocument>()
    const second = deferred<ProfileDocument>()
    const get = vi
      .fn()
      .mockResolvedValueOnce(HOUSE)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    const newest = `${ANALYZED}- Newest.\n`
    await open([HOUSE], { get })
    type('mine')
    act(() => void window.dispatchEvent(new Event('focus')))
    act(() => void window.dispatchEvent(new Event('focus')))

    await act(async () =>
      second.resolve({ ...HOUSE, profile: { markdown: newest, updatedAt: '2026-12-11T10:00:00.000Z' } })
    )
    await act(async () => first.resolve(REWRITTEN_DOC))
    fireEvent.click(await screen.findByRole('button', { name: 'Revert' }))

    expect(editorView().state.doc.toString()).toBe(newest)
  })

  it('keeps the version returned by a refused save over an older check', async () => {
    const late = deferred<ProfileDocument>()
    const get = vi.fn().mockResolvedValueOnce(HOUSE).mockReturnValueOnce(late.promise)
    const newest = `${ANALYZED}- Newest.\n`
    const current = { ...HOUSE, profile: { markdown: newest, updatedAt: '2026-12-11T10:00:00.000Z' } }
    const saving = deferred<{ status: 'conflict'; current: ProfileDocument }>()
    const save = vi.fn().mockReturnValue(saving.promise)
    await open([HOUSE], { get, save })
    type('mine')
    act(() => void window.dispatchEvent(new Event('focus')))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await act(async () => {
      saving.resolve({ status: 'conflict', current })
      late.resolve(REWRITTEN_DOC)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Revert' }))

    expect(editorView().state.doc.toString()).toBe(newest)
  })

  it('does nothing when the profile has not changed', async () => {
    await open([HOUSE])
    type('mine')

    act(() => void window.dispatchEvent(new Event('focus')))

    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(screen.queryByRole('button', { name: 'Keep both' })).toBeNull()
  })

  it('goes back to the stored version on Revert while the analysis awaits', async () => {
    const save = vi.fn().mockResolvedValue({ status: 'conflict', current: REWRITTEN_DOC })
    await open([HOUSE], { save })
    type('mine')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByRole('button', { name: 'Keep both' })

    fireEvent.click(screen.getByRole('button', { name: 'Revert' }))

    expect(editorView().state.doc.toString()).toBe(ANALYZED)
    expect(screen.queryByRole('button', { name: 'Keep both' })).toBeNull()
  })

  it('shows why a profile could not be loaded', async () => {
    window.hub = fakeHub({
      profiles: {
        list: async () => [HOUSE],
        get: async () => {
          throw new Error('The server is not running')
        }
      }
    })
    render(<ProfilesScreen />)

    expect(await screen.findByText('The server is not running')).toBeTruthy()
    expect(screen.queryByRole('textbox', { name: 'Profile' })).toBeNull()
  })
})
