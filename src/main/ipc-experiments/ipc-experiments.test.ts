import { beforeEach, describe, expect, it, vi } from 'vitest'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

import { registerExperimentsIpc } from './ipc-experiments'

/** A source whose every call answers with its own name, so a wrong wiring shows. */
function source() {
  return {
    open: vi.fn(async () => 'e-new' as never),
    list: vi.fn(async () => 'list' as never),
    get: vi.fn(async () => 'get' as never),
    startTest: vi.fn(async () => 'startTest' as never),
    close: vi.fn(async () => 'close' as never),
    testRecord: vi.fn(async () => 'testRecord' as never),
    canvas: vi.fn(async () => 'canvas' as never),
    choose: vi.fn(async () => 'choose' as never),
    comment: vi.fn(async () => 'comment' as never)
  }
}

/** Calls a registered channel the way the renderer's `invoke` does. */
const invoke = (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)

beforeEach(() => handlers.clear())

describe('registerExperimentsIpc', () => {
  it('serves the list, one experiment, its canvas, a choice, a comment, the start of a test, the end of a session and a test record, each on its own channel', async () => {
    const experiments = source()
    registerExperimentsIpc(experiments)

    expect(await invoke('hub:experiments:open', 'Dialogue dash', 's-1')).toBe('e-new')
    expect(await invoke('hub:experiments:list')).toBe('list')
    expect(await invoke('hub:experiments:get', 'e1')).toBe('get')
    expect(await invoke('hub:experiments:start-test', 't1')).toBe('startTest')
    expect(await invoke('hub:experiments:close', 'e1')).toBe('close')
    expect(await invoke('hub:experiments:test-record', 't1')).toBe('testRecord')
    expect(await invoke('hub:experiments:canvas', 'e1')).toBe('canvas')
    expect(await invoke('hub:experiments:choose', 'c1', 'Today')).toBe('choose')
    expect(await invoke('hub:experiments:comment', 'c1', 'Why?')).toBe('comment')

    expect(experiments.open).toHaveBeenCalledWith('Dialogue dash', 's-1')
    expect(experiments.get).toHaveBeenCalledWith('e1')
    expect(experiments.startTest).toHaveBeenCalledOnce()
    expect(experiments.startTest).toHaveBeenCalledWith('t1')
    expect(experiments.close).toHaveBeenCalledWith('e1')
    expect(experiments.testRecord).toHaveBeenCalledWith('t1')
    expect(experiments.canvas).toHaveBeenCalledWith('e1')
    expect(experiments.choose).toHaveBeenCalledWith('c1', 'Today')
    expect(experiments.comment).toHaveBeenCalledWith('c1', 'Why?')
    expect([...handlers.keys()].sort()).toEqual([
      'hub:experiments:canvas',
      'hub:experiments:choose',
      'hub:experiments:close',
      'hub:experiments:comment',
      'hub:experiments:get',
      'hub:experiments:list',
      'hub:experiments:open',
      'hub:experiments:start-test',
      'hub:experiments:test-record'
    ])
  })
})
