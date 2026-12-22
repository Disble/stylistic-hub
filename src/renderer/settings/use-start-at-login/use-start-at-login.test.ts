// @vitest-environment happy-dom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakeHub } from '../../fake-hub'
import { useStartAtLogin } from './use-start-at-login'

/** A promise whose answer the test gives later, to unmount before the main process answers. */
function later<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

describe('useStartAtLogin', () => {
  it('is on until the main process answers, then shows the saved choice', async () => {
    window.hub = fakeHub({ startup: { get: async () => false } })
    const { result } = renderHook(() => useStartAtLogin())

    expect(result.current.on).toBe(true)
    await waitFor(() => expect(result.current.on).toBe(false))
    expect(result.current.error).toBeUndefined()
  })

  it('shows why the choice could not be loaded', async () => {
    window.hub = fakeHub({
      startup: {
        get: async () => {
          throw new Error('cannot read')
        }
      }
    })
    const { result } = renderHook(() => useStartAtLogin())

    await waitFor(() => expect(result.current.error).toBe('cannot read'))
    expect(result.current.on).toBe(true)
  })

  it('ignores an answer that arrives after it is gone', async () => {
    const answered = later<boolean>()
    const failed = later<boolean>()
    window.hub = fakeHub({ startup: { get: () => answered.promise } })
    const first = renderHook(() => useStartAtLogin())
    window.hub = fakeHub({ startup: { get: () => failed.promise } })
    const second = renderHook(() => useStartAtLogin())

    first.unmount()
    second.unmount()
    await act(async () => {
      answered.resolve(false)
      failed.reject(new Error('cannot read'))
      await Promise.allSettled([answered.promise, failed.promise])
    })

    expect(first.result.current.on).toBe(true)
    expect(second.result.current.error).toBeUndefined()
  })

  it('saves a toggle and keeps it', async () => {
    window.hub = fakeHub()
    const { result } = renderHook(() => useStartAtLogin())
    await waitFor(() => expect(result.current.saving).toBe(false))

    await act(() => result.current.toggle(false))

    expect(result.current.on).toBe(false)
    await expect(window.hub.startup.get()).resolves.toBe(false)
    expect(result.current.error).toBeUndefined()
  })

  it('puts the choice back and shows why when a toggle cannot be saved', async () => {
    window.hub = fakeHub({
      startup: {
        set: async () => {
          throw new Error('cannot save')
        }
      }
    })
    const { result } = renderHook(() => useStartAtLogin())
    await waitFor(() => expect(result.current.on).toBe(true))

    await act(() => result.current.toggle(false))

    expect(result.current.on).toBe(true)
    expect(result.current.error).toBe('cannot save')
    expect(result.current.saving).toBe(false)
  })
})
