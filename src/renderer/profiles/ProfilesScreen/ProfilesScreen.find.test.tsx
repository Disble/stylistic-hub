// @vitest-environment happy-dom
import { EditorView } from '@codemirror/view'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { ProfilesScreen } from './ProfilesScreen'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/**
 * happy-dom fires `selectionchange` the moment a focused node leaves the page, in the middle of the view's own
 * update; a browser fires it later. The test defers it the way a browser does.
 */
function fireSelectionChangeLater(): void {
  const dispatch = document.dispatchEvent.bind(document)
  vi.spyOn(document, 'dispatchEvent').mockImplementation((event) => {
    if (event.type !== 'selectionchange') return dispatch(event)
    queueMicrotask(() => void dispatch(event))
    return true
  })
}

/** A profile where "pausa" comes three times, in lines apart. */
const HOUSE: ProfileDocument = {
  id: 'd1',
  title: 'La casa del rÃ­o',
  genre: 'narrativa-literaria',
  profile: {
    markdown:
      '# Perfil\n\n## PATRONES\n\n- Una pausa breve.\n\n- Otra Pausa larga.\n\n- Sin coma, con pausa.\n',
    updatedAt: '2026-12-10T09:00:00.000Z'
  }
}

/** The editor's CodeMirror view. */
function editorView(): EditorView {
  const view = EditorView.findFromDOM(document.querySelector<HTMLElement>('.cm-editor')!)
  if (!view) throw new Error('no editor view')
  return view
}

/** Shows the screen over a hub that has the profile. */
async function open() {
  fireSelectionChangeLater()
  window.hub = fakeHub({ profiles: { list: async () => [HOUSE], get: async () => HOUSE } })
  render(<ProfilesScreen />)
  await screen.findByRole('textbox', { name: 'Profile' })
}

/** Presses Ctrl+F in the text, and returns the find field. */
function openFind(): HTMLInputElement {
  fireEvent.keyDown(screen.getByRole('textbox', { name: 'Profile' }), { key: 'f', ctrlKey: true })
  return screen.getByRole('textbox', { name: 'Find in the profile' })
}

/** Types `text` into the find field. */
function search(field: HTMLInputElement, text: string): void {
  fireEvent.input(Object.assign(field, { value: text }))
}

/** What the count of the bar says. */
function count(): string | null {
  return screen.getByRole('status').textContent
}

describe.each(['Live', 'Source'])('ProfilesScreen: find in the %s view', (view) => {
  async function openView() {
    await open()
    if (view === 'Source') fireEvent.click(screen.getByRole('button', { name: 'Source' }))
  }

  it('counts and highlights the matches, and moves between them', async () => {
    await openView()
    const field = openFind()

    search(field, 'pausa')

    expect(count()).toBe('1 of 3')
    expect(document.querySelectorAll('.cm-searchMatch')).toHaveLength(3)
    expect(document.querySelectorAll('.cm-searchMatch-selected')).toHaveLength(1)
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(count()).toBe('2 of 3')
    fireEvent.keyDown(field, { key: 'Enter' })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(count()).toBe('1 of 3')
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })
    expect(count()).toBe('3 of 3')
    fireEvent.click(screen.getByRole('button', { name: 'Previous match' }))
    expect(count()).toBe('2 of 3')
    fireEvent.click(screen.getByRole('button', { name: 'Next match' }))
    expect(count()).toBe('3 of 3')
  })

  it('selects the match it moves to, so the text scrolls there', async () => {
    await openView()
    const field = openFind()

    search(field, 'pausa')
    fireEvent.keyDown(field, { key: 'Enter' })

    const { from, to } = editorView().state.selection.main
    expect(editorView().state.sliceDoc(from, to)).toBe('Pausa')
  })

  it('does not offer "Ask Pi" for the match it selects while the user searches', async () => {
    await openView()
    const field = openFind()
    act(() => field.focus())

    search(field, 'pausa')
    fireEvent.keyDown(field, { key: 'Enter' })

    expect(screen.queryByRole('button', { name: /Ask Pi/ })).toBeNull()
  })

  it('says when nothing matches', async () => {
    await openView()
    const field = openFind()

    search(field, 'zzz')

    expect(count()).toBe('No matches')
    expect(document.querySelector('.cm-searchMatch')).toBeNull()
  })

  it('closes with Esc and gives the focus back to the text', async () => {
    await openView()
    const field = openFind()
    search(field, 'pausa')
    act(() => field.focus())

    fireEvent.keyDown(field, { key: 'Escape' })

    expect(screen.queryByRole('textbox', { name: 'Find in the profile' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Profile' }))
  })
})

describe('ProfilesScreen: find', () => {
  it('starts from the selected text, and the close button closes the bar', async () => {
    await open()
    const view = editorView()
    act(() => view.dispatch({ selection: { anchor: 15, head: 20 } }))

    const field = openFind()

    expect(field.value).toBe(view.state.sliceDoc(15, 20))
    fireEvent.click(screen.getByRole('button', { name: 'Close find' }))
    expect(screen.queryByRole('textbox', { name: 'Find in the profile' })).toBeNull()
  })

  it('leaves the editing as it was: with the bar open, typing flags the change and Save sends it', async () => {
    const save = vi.fn(async (id: string, markdown: string) => ({
      status: 'saved' as const,
      document: { ...HOUSE, id, profile: { markdown, updatedAt: '2026-12-12T09:00:00.000Z' } }
    }))
    fireSelectionChangeLater()
    window.hub = fakeHub({ profiles: { list: async () => [HOUSE], get: async () => HOUSE, save } })
    render(<ProfilesScreen />)
    await screen.findByRole('textbox', { name: 'Profile' })
    openFind()

    act(() => editorView().dispatch({ changes: { from: 0, insert: 'Nuevo ' }, userEvent: 'input.type' }))
    expect(screen.getByText('Unsaved changes')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Saved · used by the next analysis')).toBeTruthy()
    expect(save).toHaveBeenCalledWith('d1', `Nuevo ${HOUSE.profile.markdown}`, HOUSE.profile.updatedAt)
  })
})
