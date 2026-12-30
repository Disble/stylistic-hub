// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeHub } from '../../fake-hub'
import { useExaKey } from '../use-exa-key'
import { ExaKeySection } from './ExaKeySection'

afterEach(cleanup)

/** A promise whose answer the test gives later, to see the removing state. */
function later<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

/** The section over the real hook and a fake IPC. */
function Section() {
  const exaKey = useExaKey()
  return <ExaKeySection exaKey={exaKey} />
}

/** Renders the section over a fake hub, without a saved key unless overridden. */
function show(overrides: Parameters<typeof fakeHub>[0] = {}) {
  window.hub = fakeHub(overrides)
  render(<Section />)
}

/** The secret field, once the hook has read the key state. */
const field = () => screen.findByLabelText('Exa API key')

describe('ExaKeySection', () => {
  it('shows the explanation and the no-key state with a secret field and Save key', async () => {
    show()

    expect(await screen.findByRole('heading', { level: 2, name: 'Web search' })).toBeTruthy()
    expect(
      screen.getByText(
        'Web searches run only when you allow them for a question, and Exa receives the search text. A key of your own is optional and only lifts the free limit; without one, searches keep working.'
      )
    ).toBeTruthy()
    expect(screen.getByText('No key saved')).toBeTruthy()
    expect((await field()).getAttribute('type')).toBe('password')
    expect(screen.getByRole('button', { name: 'Save key' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })

  it('saves the typed key, clears the field and shows the saved state', async () => {
    const save = vi.fn(async () => undefined)
    show({ exaKey: { save } })

    fireEvent.change(await field(), { target: { value: '  exa-secret  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save key' }))

    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith('  exa-secret  '))
    expect(await screen.findByText('Key saved')).toBeTruthy()
    expect(screen.queryByLabelText('Exa API key')).toBeNull()
    expect(screen.getByRole('button', { name: 'Replace' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy()
  })

  it('saves through the form, so Enter in the field submits the key', async () => {
    const save = vi.fn(async () => undefined)
    show({ exaKey: { save } })

    const input = await field()
    fireEvent.change(input, { target: { value: 'exa-secret' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith('exa-secret'))
    expect(await screen.findByText('Key saved')).toBeTruthy()
  })

  it('shows saving and keeps the field disabled until the save finishes', async () => {
    const pending = later<void>()
    const save = vi.fn(() => pending.promise)
    show({ exaKey: { save } })

    fireEvent.change(await field(), { target: { value: 'exa-secret' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save key' }))

    const saving = await screen.findByRole('button', { name: 'Saving…' })
    expect((saving as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByLabelText('Exa API key') as HTMLInputElement).disabled).toBe(true)
    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    await waitFor(() => expect(screen.queryByText('Key saved')).toBeTruthy())
  })

  it('replaces a saved key and clears the field after saving it', async () => {
    const save = vi.fn(async () => undefined)
    show({ exaKey: { saved: async () => true, save } })
    await screen.findByText('Key saved')

    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    const input = await field()
    expect(screen.getByText('Key saved')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy()
    fireEvent.change(input, { target: { value: 'new-exa-secret' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save key' }))

    await waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith('new-exa-secret'))
    await waitFor(() => expect(screen.queryByLabelText('Exa API key')).toBeNull())
    expect(screen.getByText('Key saved')).toBeTruthy()
  })

  it('cancels replacing and drops the draft key', async () => {
    show({ exaKey: { saved: async () => true } })
    await screen.findByText('Key saved')

    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    fireEvent.change(await field(), { target: { value: 'draft-secret' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByLabelText('Exa API key')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    expect(((await field()) as HTMLInputElement).value).toBe('')
  })

  it('shows removing and returns to the no-key state after the key is removed', async () => {
    const removal = later<void>()
    show({ exaKey: { saved: async () => true, remove: () => removal.promise } })
    await screen.findByText('Key saved')

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))

    const removing = await screen.findByRole('button', { name: 'Removing…' })
    expect((removing as HTMLButtonElement).disabled).toBe(true)
    await act(async () => {
      removal.resolve()
      await removal.promise
    })
    await waitFor(() => expect(screen.queryByText('Key saved')).toBeNull())
    expect(await field()).toBeTruthy()
  })

  it('keeps the field and shows why when a key cannot be saved', async () => {
    show({
      exaKey: {
        save: async () => {
          throw new Error('The Exa key must be a single line.')
        }
      }
    })

    const input = await field()
    fireEvent.change(input, { target: { value: 'bad-key' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save key' }))

    expect(await screen.findByText('The Exa key must be a single line.')).toBeTruthy()
    expect(screen.queryByText('Key saved')).toBeNull()
    expect(screen.getByLabelText('Exa API key')).toBeTruthy()
  })
})
