import { describe, expect, it, vi } from 'vitest'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

import { registerAnalysesIpc } from './ipc-analyses'

describe('registerAnalysesIpc', () => {
  it('answers the running analyses', async () => {
    const running = vi.fn(async () => [])
    registerAnalysesIpc({ running })

    await expect(handlers.get('hub:analyses:running')?.({})).resolves.toEqual([])
    expect(running).toHaveBeenCalledOnce()
  })
})
