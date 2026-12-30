// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeHub } from '../../fake-hub'
import { useExaKey } from './use-exa-key'

afterEach(cleanup)

/** A promise whose answer the test gives later, to observe a state while the main process works. */
function later<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

describe('useExaKey', () => {
  it('starts with no key and shows whether the main process has one', async () => {
    window.hub = fakeHub({ exaKey: { saved: async () => true } })
    const { result } = renderHook(() => useExaKey())

    expect(result.current.saved).toBe(false)
    await waitFor(() => expect(result.current.saved).toBe(true))
    expect(result.current.error).toBeUndefined()
  })

  it('shows why the key state could not be read', async () => {
    window.hub = fakeHub({
      exaKey: {
        saved: async () => {
          throw new Error('cannot read the key file')
        }
      }
    })
    const { result } = renderHook(() => useExaKey())

    await waitFor(() => expect(result.current.error).toBe('cannot read the key file'))
    expect(result.current.saved).toBe(false)
  })

  it('ignores an answer that arrives after it is gone', async () => {
    const answered = later<boolean>()
    window.hub = fakeHub({ exaKey: { saved: () => answered.promise } })
    const { result, unmount } = renderHook(() => useExaKey())

    unmount()
    await act(async () => {
      answered.resolve(true)
      await answered.promise
    })

    expect(result.current.saved).toBe(false)
  })

  it('saves a key, leaves replacing and returns true', async () => {
    const save = vi.fn(async () => undefined)
    window.hub = fakeHub({ exaKey: { saved: async () => true, save } })
    const { result } = renderHook(() => useExaKey())
    await waitFor(() => expect(result.current.saved).toBe(true))
    act(() => result.current.beginReplace())

    let saved = false
    await act(async () => {
      saved = await result.current.save('  exa-secret  ')
    })

    expect(saved).toBe(true)
    expect(save).toHaveBeenCalledExactlyOnceWith('  exa-secret  ')
    expect(result.current.saved).toBe(true)
    expect(result.current.replacing).toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('reports why a key could not be saved, stays editable and returns false', async () => {
    window.hub = fakeHub({
      exaKey: {
        save: async () => {
          throw new Error('The Exa key is empty.')
        }
      }
    })
    const { result } = renderHook(() => useExaKey())

    let saved = true
    await act(async () => {
      saved = await result.current.save('   ')
    })

    expect(saved).toBe(false)
    expect(result.current.error).toBe('The Exa key is empty.')
    expect(result.current.saved).toBe(false)
    expect(result.current.saving).toBe(false)
  })

  it('opens and cancels replacing without losing the saved key', async () => {
    window.hub = fakeHub({ exaKey: { saved: async () => true } })
    const { result } = renderHook(() => useExaKey())
    await waitFor(() => expect(result.current.saved).toBe(true))

    act(() => result.current.beginReplace())
    expect(result.current.replacing).toBe(true)
    act(() => result.current.cancelReplace())

    expect(result.current.replacing).toBe(false)
    expect(result.current.saved).toBe(true)
  })

  it('shows removing until the main process removes the key', async () => {
    const removal = later<void>()
    window.hub = fakeHub({ exaKey: { saved: async () => true, remove: () => removal.promise } })
    const { result } = renderHook(() => useExaKey())
    await waitFor(() => expect(result.current.saved).toBe(true))

    let pending: Promise<void> = Promise.resolve()
    act(() => {
      pending = result.current.remove()
    })
    expect(result.current.removing).toBe(true)

    await act(async () => {
      removal.resolve()
      await pending
    })

    expect(result.current.removing).toBe(false)
    expect(result.current.saved).toBe(false)
  })

  it('keeps the saved key and reports why when removal fails', async () => {
    window.hub = fakeHub({
      exaKey: {
        saved: async () => true,
        remove: async () => {
          throw new Error('The key file is locked.')
        }
      }
    })
    const { result } = renderHook(() => useExaKey())
    await waitFor(() => expect(result.current.saved).toBe(true))

    await act(() => result.current.remove())

    expect(result.current.saved).toBe(true)
    expect(result.current.removing).toBe(false)
    expect(result.current.error).toBe('The key file is locked.')
  })
})
