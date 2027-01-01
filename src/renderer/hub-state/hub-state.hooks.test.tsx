// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Library, ServerStatus, WordStatus } from '../../shared/bridge'
import { fakeHub } from '../fake-hub'
import { useLibrary, useServerStatus, useWordStatus } from './hub-state'

afterEach(cleanup)

/** A running local server. */
const RUNNING: ServerStatus = {
  state: 'running',
  version: '1.0.0',
  address: 'https://localhost:41730',
  crashes: 0
}

/** Word with the hub certificate trusted and the add-in registered. */
const WORD_READY: WordStatus = { available: true, caTrusted: true, addinRegistered: true }

/** An empty Library after a catalog check. */
const LIBRARY: Library = { firstRun: false, catalog: true, components: [] }

describe('useServerStatus', () => {
  it('reads the status once, then follows the pushed changes', async () => {
    let push: (status: ServerStatus) => void = () => undefined
    window.hub = fakeHub({
      server: {
        status: async () => RUNNING,
        onStatus: (listener) => ((push = listener), () => undefined)
      }
    })
    const { result } = renderHook(() => useServerStatus())

    expect(result.current).toBeUndefined()
    await waitFor(() => expect(result.current).toEqual(RUNNING))
    const restarting: ServerStatus = { ...RUNNING, state: 'restarting', restartInMs: 100 }
    act(() => push(restarting))

    expect(result.current).toEqual(restarting)
  })

  it('stops listening once unmounted, and ignores a read that answers after', async () => {
    const unsubscribe = vi.fn()
    let answer: (status: ServerStatus) => void = () => undefined
    window.hub = fakeHub({
      server: {
        status: () => new Promise((resolve) => (answer = resolve)),
        onStatus: () => unsubscribe
      }
    })
    const { result, unmount } = renderHook(() => useServerStatus())

    unmount()
    answer(RUNNING)
    await Promise.resolve()

    expect(unsubscribe).toHaveBeenCalledOnce()
    expect(result.current).toBeUndefined()
  })
})

describe('useWordStatus', () => {
  it('reads Word again after a catalog check and on refresh, with the same refresh function', async () => {
    let checked = () => undefined as void
    const unsubscribe = vi.fn()
    let current = WORD_READY
    const read = vi.fn(async () => current)
    window.hub = fakeHub({
      word: { status: read },
      library: {
        onChecked: (listener) => {
          checked = listener
          return unsubscribe
        }
      }
    })
    const { result, unmount } = renderHook(() => useWordStatus())

    await waitFor(() => expect(result.current.status).toEqual(WORD_READY))
    const refresh = result.current.refresh
    current = { ...WORD_READY, addinRegistered: false }
    act(() => checked())
    await waitFor(() => expect(result.current.status).toEqual(current))
    expect(read).toHaveBeenCalledTimes(2)
    expect(result.current.refresh).toBe(refresh)

    current = WORD_READY
    act(() => result.current.refresh())
    await waitFor(() => expect(result.current.status).toEqual(WORD_READY))
    expect(read).toHaveBeenCalledTimes(3)

    unmount()
    expect(unsubscribe).toHaveBeenCalledOnce()
  })
})

describe('useLibrary', () => {
  it('reads the Library again after a catalog check, with the same refresh function', async () => {
    let checked = () => undefined as void
    const before: Library = { ...LIBRARY, catalog: false }
    const answers = [before, LIBRARY]
    const list = vi.fn(async () => answers.shift() ?? LIBRARY)
    window.hub = fakeHub({
      library: {
        list,
        onChecked: (listener) => {
          checked = listener
          return () => undefined
        }
      }
    })
    const { result } = renderHook(() => useLibrary())

    await waitFor(() => expect(result.current.library).toEqual(before))
    const refresh = result.current.refresh
    act(() => checked())
    await waitFor(() => expect(result.current.library).toEqual(LIBRARY))
    expect(list).toHaveBeenCalledTimes(2)
    expect(result.current.refresh).toBe(refresh)
  })
})
