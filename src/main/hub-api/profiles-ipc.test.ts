import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { HubBridge } from '../../shared/bridge'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

import { registerProfilesIpc } from './profiles-ipc'

beforeEach(() => handlers.clear())

describe('registerProfilesIpc', () => {
  it('maps each channel to its API call with the renderer arguments', async () => {
    const calls: unknown[][] = []
    const record =
      (name: string) =>
      async (...args: unknown[]) => {
        calls.push([name, ...args])
        return name
      }
    const api = {
      list: record('list'),
      get: record('get'),
      save: record('save'),
      rename: record('rename'),
      propose: record('propose'),
      capabilities: record('capabilities')
    } as unknown as HubBridge['profiles']

    registerProfilesIpc(api)

    const event = {}
    expect([...handlers.keys()].sort()).toEqual([
      'hub:profiles:cancel-proposal',
      'hub:profiles:capabilities',
      'hub:profiles:get',
      'hub:profiles:list',
      'hub:profiles:propose',
      'hub:profiles:rename',
      'hub:profiles:save'
    ])
    await handlers.get('hub:profiles:list')?.(event)
    await handlers.get('hub:profiles:get')?.(event, 'a')
    await handlers.get('hub:profiles:save')?.(event, 'a', '# m', null)
    await handlers.get('hub:profiles:rename')?.(event, 'a', 'T')
    await handlers.get('hub:profiles:propose')?.(event, 'a', '# m', 'req')
    await handlers.get('hub:profiles:capabilities')?.(event)
    expect(calls).toEqual([
      ['list'],
      ['get', 'a'],
      ['save', 'a', '# m', null],
      ['rename', 'a', 'T'],
      ['propose', 'a', '# m', 'req'],
      ['capabilities']
    ])
  })

  it("sends a proposal's progress back to the window that asked, tagged with its request id", async () => {
    const api = {
      propose: async (...args: unknown[]) => {
        const options = args[3] as { onProgress?: (progress: unknown) => void } | undefined
        options?.onProgress?.({ type: 'stage', stage: 'waiting' })
        return 'done'
      }
    } as unknown as HubBridge['profiles']
    registerProfilesIpc(api)
    const sent: unknown[][] = []
    const event = { sender: { send: (...args: unknown[]) => sent.push(args), isDestroyed: () => false } }

    await handlers.get('hub:profiles:propose')?.(event, 'a', '# m', 'req', 'request-1')
    await handlers.get('hub:profiles:propose')?.(event, 'a', '# m', 'req')

    expect(sent).toEqual([
      ['hub:profiles:progress', { requestId: 'request-1', progress: { type: 'stage', stage: 'waiting' } }]
    ])
  })

  it('drops the progress of a window that closed while the proposal works, without throwing', async () => {
    const api = {
      propose: async (...args: unknown[]) => {
        const options = args[3] as { onProgress?: (progress: unknown) => void } | undefined
        options?.onProgress?.({ type: 'stage', stage: 'writing' })
        return 'done'
      }
    } as unknown as HubBridge['profiles']
    registerProfilesIpc(api)
    const send = vi.fn(() => {
      throw new Error('Object has been destroyed')
    })
    const event = { sender: { send, isDestroyed: () => true } }

    await expect(handlers.get('hub:profiles:propose')?.(event, 'a', '# m', 'req', 'request-1')).resolves.toBe(
      'done'
    )
    expect(send).not.toHaveBeenCalled()
  })

  it('cancels only a proposal of the window that asks, by its request id', async () => {
    const proposed: unknown[] = []
    const canceled: unknown[] = []
    const api = {
      propose: async (...args: unknown[]) => proposed.push((args[3] as { requestId?: string }).requestId),
      cancelProposal: async (requestId: string) => void canceled.push(requestId)
    } as unknown as HubBridge['profiles']
    registerProfilesIpc(api)
    const first = { sender: { id: 1 } }
    const second = { sender: { id: 2 } }

    await handlers.get('hub:profiles:propose')?.(first, 'a', '#', 'x', 'r1')
    await handlers.get('hub:profiles:cancel-proposal')?.(second, 'r1')
    await handlers.get('hub:profiles:cancel-proposal')?.(first, 'r1')

    expect(proposed).toHaveLength(1)
    expect(canceled[0]).not.toEqual(proposed[0])
    expect(canceled[1]).toEqual(proposed[0])
  })

  it('hands the pictures of a request to the proposal, and none when there are none', async () => {
    const seen: unknown[] = []
    const api = {
      propose: async (...args: unknown[]) => seen.push(args[3])
    } as unknown as HubBridge['profiles']
    registerProfilesIpc(api)
    const event = { sender: { send: () => undefined } }
    const picture = { mimeType: 'image/png', data: 'iVBORw0KGgo=' }

    await handlers.get('hub:profiles:propose')?.(event, 'a', '#', 'x', 'r1', [picture])
    await handlers.get('hub:profiles:propose')?.(event, 'a', '#', 'x', 'r2', undefined)

    expect(seen[0]).toMatchObject({ images: [picture] })
    expect(seen[1]).not.toHaveProperty('images')
  })
})
