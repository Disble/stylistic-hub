// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LanguageToolStatus } from '../../shared/bridge'
import { fakeHub } from '../fake-hub'
import { useLanguageToolStatus } from './hub-state'

afterEach(cleanup)

describe('useLanguageToolStatus', () => {
  it('reads the status once, then follows the pushed changes', async () => {
    let push: (status: LanguageToolStatus) => void = () => undefined
    window.hub = fakeHub({
      languageTool: {
        status: async () => ({ state: 'downloading', receivedBytes: 1, totalBytes: 4 }),
        onStatus: (listener) => ((push = listener), () => undefined)
      }
    })
    const { result } = renderHook(() => useLanguageToolStatus())

    expect(result.current).toBeUndefined()
    await waitFor(() =>
      expect(result.current).toEqual({ state: 'downloading', receivedBytes: 1, totalBytes: 4 })
    )
    act(() => push({ state: 'ready' }))

    expect(result.current).toEqual({ state: 'ready' })
  })

  it('stops listening once unmounted, and ignores a read that answers after', async () => {
    const unsubscribe = vi.fn()
    let answer: (status: LanguageToolStatus) => void = () => undefined
    window.hub = fakeHub({
      languageTool: {
        status: () => new Promise((resolve) => (answer = resolve)),
        onStatus: () => unsubscribe
      }
    })
    const { result, unmount } = renderHook(() => useLanguageToolStatus())

    unmount()
    answer({ state: 'ready' })
    await Promise.resolve()

    expect(unsubscribe).toHaveBeenCalledOnce()
    expect(result.current).toBeUndefined()
  })
})
