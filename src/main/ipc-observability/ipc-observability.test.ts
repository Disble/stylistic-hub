import { beforeEach, describe, expect, it, vi } from 'vitest'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

import { registerObservabilityIpc } from './ipc-observability'

/** A source whose every read answers with its own name, so a wrong wiring shows. */
function source() {
  return {
    totals: vi.fn(async () => 'totals' as never),
    breakdown: vi.fn(async () => 'breakdown' as never),
    series: vi.fn(async () => 'series' as never),
    author: vi.fn(async () => 'author' as never),
    analyses: vi.fn(async () => 'analyses' as never),
    requests: vi.fn(async () => 'requests' as never),
    suggestions: vi.fn(async () => 'suggestions' as never),
    analysis: vi.fn(async () => 'analysis' as never)
  }
}

/** Calls a registered channel the way the renderer's `invoke` does. */
const invoke = (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)

beforeEach(() => handlers.clear())

describe('registerObservabilityIpc', () => {
  it.each([
    ['totals', { model: 'm' }],
    ['breakdown', { by: 'step' }],
    ['series', { step: 's' }],
    ['author', { documentKey: 'd' }],
    ['analyses', { limit: 5 }],
    ['requests', { sort: 'duration' }],
    ['suggestions', { decision: 'none' }]
  ] as const)('passes the %s query to the source and answers what it answers', async (name, query) => {
    const observability = source()
    registerObservabilityIpc(observability)

    await expect(invoke(`hub:observability:${name}`, query)).resolves.toBe(name)

    expect(observability[name]).toHaveBeenCalledWith(query)
  })

  it('reads one analysis by its id', async () => {
    const observability = source()
    registerObservabilityIpc(observability)

    await expect(invoke('hub:observability:analysis', 'a1')).resolves.toBe('analysis')

    expect(observability.analysis).toHaveBeenCalledWith('a1')
  })

  it('lets the source failure reach the renderer', async () => {
    const observability = source()
    observability.analysis.mockRejectedValueOnce(new Error('No such analysis.'))
    registerObservabilityIpc(observability)

    await expect(invoke('hub:observability:analysis', 'gone')).rejects.toThrow('No such analysis.')
  })
})
