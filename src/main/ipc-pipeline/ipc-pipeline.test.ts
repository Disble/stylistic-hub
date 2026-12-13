import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PipelineView } from '../../shared/bridge'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

import { registerPipelineIpc } from './ipc-pipeline'

/** An empty pipeline, enough to tell answers apart. */
const VIEW: PipelineView = { schemaVersion: 1, steps: [], fastMode: true }

/** Registers the pipeline IPC over stubs and returns them, with a way to call a channel. */
function register() {
  const calls: string[] = []
  const api = {
    get: vi.fn(async () => VIEW),
    setOption: vi.fn(async () => ({}) as never),
    clearModels: vi.fn(async () => {
      calls.push('clear')
      return VIEW
    })
  }
  const provider = {
    setModel: vi.fn(async (p: string, id: string) => {
      calls.push(`set ${p}/${id}`)
      return { provider: p, id, name: id }
    })
  }
  registerPipelineIpc(api, provider)
  const invoke = (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)
  return { api, provider, calls, invoke }
}

beforeEach(() => handlers.clear())

describe('registerPipelineIpc', () => {
  it('reads the pipeline', async () => {
    const { invoke } = register()

    await expect(invoke('hub:pipeline:get')).resolves.toEqual(VIEW)
  })

  it('saves one option of one step', async () => {
    const { api, invoke } = register()

    await invoke('hub:pipeline:set-option', 'correction', 'model', 'openai/gpt-5.4')

    expect(api.setOption).toHaveBeenCalledWith('correction', 'model', 'openai/gpt-5.4')
  })

  it('uses one model everywhere: sets the global model first, then forgets every step model', async () => {
    const { calls, invoke } = register()

    await expect(invoke('hub:pipeline:use-model-everywhere', 'anthropic', 'claude-sonnet')).resolves.toEqual(
      VIEW
    )

    expect(calls).toEqual(['set anthropic/claude-sonnet', 'clear'])
  })

  it('keeps the step models when the global model could not be set', async () => {
    const { api, provider, invoke } = register()
    provider.setModel.mockRejectedValueOnce(new Error('Pi does not offer that model.'))

    await expect(invoke('hub:pipeline:use-model-everywhere', 'anthropic', 'gone')).rejects.toThrow(
      'Pi does not offer that model.'
    )
    expect(api.clearModels).not.toHaveBeenCalled()
  })
})
