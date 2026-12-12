import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { VoiceStatus } from '../../../shared/bridge'
import { VOICE_MAX_RECORDING_MS, VOICE_SAMPLE_RATE } from '../protocol'
import { registerVoiceIpc } from './ipc'

/** The handlers the registration put on `ipcMain`, by channel. */
const handlers = vi.hoisted(() => new Map<string, (...args: unknown[]) => unknown>())

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => handlers.set(channel, handler)
  }
}))

beforeEach(() => handlers.clear())

/** Services whose calls the test can read. */
function services() {
  let emit: (status: VoiceStatus) => void = () => undefined
  const model = {
    status: vi.fn(async (): Promise<VoiceStatus> => ({ state: 'ready' })),
    download: vi.fn(async (): Promise<VoiceStatus> => ({ state: 'ready' })),
    cancel: vi.fn(async () => undefined),
    onStatus: vi.fn((listener: (status: VoiceStatus) => void) => {
      emit = listener
      return () => undefined
    })
  }
  const transcriber = { transcribe: vi.fn(async () => 'hello') }
  return { model, transcriber, emit: (status: VoiceStatus) => emit(status) }
}

/** Calls the handler of `channel` as the renderer's invoke does. */
const invoke = (channel: string, ...args: unknown[]) => handlers.get(channel)?.({}, ...args)

describe('registerVoiceIpc', () => {
  it('serves the model’s status, download and cancel', async () => {
    const { model, transcriber } = services()
    registerVoiceIpc({ model, transcriber }, () => undefined)

    expect(await invoke('hub:voice:status')).toEqual({ state: 'ready' })
    expect(await invoke('hub:voice:download')).toEqual({ state: 'ready' })
    await invoke('hub:voice:cancel-download')

    expect(model.cancel).toHaveBeenCalledOnce()
  })

  it('pushes status changes to the window, when there is one', () => {
    const { model, transcriber, emit } = services()
    const send = vi.fn()
    let contents: { send: typeof send } | undefined = undefined
    registerVoiceIpc({ model, transcriber }, () => contents as never)

    emit({ state: 'absent' })
    contents = { send }
    emit({ state: 'downloading', receivedBytes: 1, totalBytes: 2 })

    expect(send).toHaveBeenCalledExactlyOnceWith('hub:voice-status', {
      state: 'downloading',
      receivedBytes: 1,
      totalBytes: 2
    })
  })

  it('transcribes a recording, and says nothing for an empty one without asking the worker', async () => {
    const { model, transcriber } = services()
    registerVoiceIpc({ model, transcriber }, () => undefined)
    const samples = new Float32Array([0.1, 0.2])

    expect(await invoke('hub:voice:transcribe', samples)).toBe('hello')
    expect(transcriber.transcribe).toHaveBeenCalledWith(samples)
    expect(await invoke('hub:voice:transcribe', new Float32Array(0))).toBe('')
    expect(transcriber.transcribe).toHaveBeenCalledTimes(1)
  })

  it('rejects anything that is not a recording, and one longer than a recording can be', async () => {
    const { model, transcriber } = services()
    registerVoiceIpc({ model, transcriber }, () => undefined)
    const tooLong = new Float32Array((VOICE_MAX_RECORDING_MS / 1000 + 2) * VOICE_SAMPLE_RATE)

    await expect(invoke('hub:voice:transcribe', 'text')).rejects.toThrow('Float32Array')
    await expect(invoke('hub:voice:transcribe', new Uint8Array(4))).rejects.toThrow('Float32Array')
    await expect(invoke('hub:voice:transcribe', tooLong)).rejects.toThrow('longer')
    expect(transcriber.transcribe).not.toHaveBeenCalled()
  })
})
