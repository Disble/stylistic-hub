// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { fakeHub } from '../../fake-hub'
import { useDeveloperSwitches } from './use-developer-switches'

afterEach(cleanup)

describe('useDeveloperSwitches', () => {
  it('has both switches off, and waits, until the server answers', async () => {
    window.hub = fakeHub()

    const { result } = renderHook(() => useDeveloperSwitches())

    expect(result.current.switches).toEqual({ metrics: false, experiments: false })
    expect(result.current.waiting).toBe(true)
    await waitFor(() => expect(result.current.waiting).toBe(false))
    expect(result.current.switches).toEqual({ metrics: false, experiments: false })
  })

  it('loads the switches the server stored', async () => {
    window.hub = fakeHub({ developer: { get: async () => ({ metrics: true, experiments: false }) } })

    const { result } = renderHook(() => useDeveloperSwitches())

    await waitFor(() => expect(result.current.switches).toEqual({ metrics: true, experiments: false }))
  })

  it('saves one switch and keeps what the server answers; a reload reads it back', async () => {
    window.hub = fakeHub()
    const first = renderHook(() => useDeveloperSwitches())
    await waitFor(() => expect(first.result.current.waiting).toBe(false))

    await act(() => first.result.current.toggle('experiments', true))

    expect(first.result.current.switches).toEqual({ metrics: false, experiments: true })
    first.unmount()
    const second = renderHook(() => useDeveloperSwitches())
    await waitFor(() => expect(second.result.current.switches).toEqual({ metrics: false, experiments: true }))
  })

  it('puts the switch back and says why when the save fails', async () => {
    window.hub = fakeHub({
      developer: {
        set: async () => {
          throw new Error('The database is locked.')
        }
      }
    })
    const { result } = renderHook(() => useDeveloperSwitches())
    await waitFor(() => expect(result.current.waiting).toBe(false))

    await act(() => result.current.toggle('metrics', true))

    expect(result.current.switches).toEqual({ metrics: false, experiments: false })
    expect(result.current.error).toBe('The database is locked.')
    expect(result.current.saving).toBe(false)
  })
})
