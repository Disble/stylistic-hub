import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LanguageToolStatus } from '../../shared/bridge'
import { registerLanguageToolIpc } from './ipc-languagetool'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

beforeEach(() => handlers.clear())

/** A LanguageTool whose calls the test can read and whose status it can push. */
function languageTool() {
  let emit: (status: LanguageToolStatus) => void = () => undefined
  const tool = {
    status: vi.fn(async (): Promise<LanguageToolStatus> => ({ state: 'absent' })),
    ensure: vi.fn(async (): Promise<LanguageToolStatus> => ({ state: 'ready' })),
    onStatus: vi.fn((listener: (status: LanguageToolStatus) => void) => {
      emit = listener
      return () => undefined
    })
  }
  return { tool, emit: (status: LanguageToolStatus) => emit(status) }
}

/** Calls the handler of `channel` as the renderer's invoke does. */
const invoke = (channel: string) => handlers.get(channel)?.({})

describe('registerLanguageToolIpc', () => {
  it('serves the current status', async () => {
    const { tool } = languageTool()
    registerLanguageToolIpc(tool, () => undefined)

    expect(await invoke('hub:languagetool:status')).toEqual({ state: 'absent' })
  })

  it('retries by asking the download to ensure LanguageTool, and answers where it ended', async () => {
    const { tool } = languageTool()
    registerLanguageToolIpc(tool, () => undefined)

    expect(await invoke('hub:languagetool:retry')).toEqual({ state: 'ready' })
    expect(tool.ensure).toHaveBeenCalledOnce()
  })

  it('pushes status changes to the window, when there is one', () => {
    const { tool, emit } = languageTool()
    const send = vi.fn()
    let contents: { send: typeof send } | undefined = undefined
    registerLanguageToolIpc(tool, () => contents as never)

    emit({ state: 'absent' })
    contents = { send }
    emit({ state: 'downloading', receivedBytes: 1, totalBytes: 2 })

    expect(send).toHaveBeenCalledExactlyOnceWith('hub:languagetool-status', {
      state: 'downloading',
      receivedBytes: 1,
      totalBytes: 2
    })
  })
})
