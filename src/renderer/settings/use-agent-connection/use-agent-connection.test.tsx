// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NO_AGENT } from '../../fake-hub/fake-hub.constants'
import { fakeHub } from '../../fake-hub'
import { POLL_MS } from './use-agent-connection.constants'
import { useAgentConnection } from './use-agent-connection'

beforeEach(() => vi.useFakeTimers())

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useAgentConnection', () => {
  it('has nothing until the server answers, then the connection', async () => {
    window.hub = fakeHub()

    const { result } = renderHook(() => useAgentConnection(true))

    expect(result.current).toBeUndefined()
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)))
    expect(result.current).toEqual(NO_AGENT)
  })

  it('asks again every few seconds, so an agent that calls later shows up', async () => {
    let last: string | null = null
    const agent = vi.fn(async () => ({ ...NO_AGENT, lastRequestAt: last }))
    window.hub = fakeHub({ developer: { agent } })
    const { result } = renderHook(() => useAgentConnection(true))
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)))
    expect(result.current?.lastRequestAt).toBeNull()

    last = '2026-12-19T10:05:00.000Z'
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))

    expect(agent).toHaveBeenCalledTimes(2)
    expect(result.current?.lastRequestAt).toBe('2026-12-19T10:05:00.000Z')
  })

  it('asks nothing while it is not enabled, and starts when it becomes so', async () => {
    const agent = vi.fn(async () => NO_AGENT)
    window.hub = fakeHub({ developer: { agent } })
    const { result, rerender } = renderHook(({ on }) => useAgentConnection(on), {
      initialProps: { on: false }
    })
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS * 2)))

    expect(agent).not.toHaveBeenCalled()
    expect(result.current).toBeUndefined()
    rerender({ on: true })
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)))

    expect(result.current).toEqual(NO_AGENT)
  })

  it('keeps what it read when the server cannot be asked, and stops asking once unmounted', async () => {
    const agent = vi.fn().mockResolvedValueOnce(NO_AGENT).mockRejectedValue(new Error('down'))
    window.hub = fakeHub({ developer: { agent } })
    const { result, unmount } = renderHook(() => useAgentConnection(true))
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS)))

    expect(result.current).toEqual(NO_AGENT)
    unmount()
    await act(async () => void (await vi.advanceTimersByTimeAsync(POLL_MS * 3)))
    expect(agent).toHaveBeenCalledTimes(2)
  })
})
