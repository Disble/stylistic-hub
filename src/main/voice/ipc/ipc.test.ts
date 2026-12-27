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
    removeRetired: vi.fn(async () => undefined),
    onStatus: vi.fn((listener: (status: VoiceStatus) => void) => {
      emit = listener
      return () => undefined
    })
  }
  const transcriber = { prepare: vi.fn(async () => undefined), transcribe: vi.fn(async () => 'hello') }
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

    emit({ state: 'absent', totalBytes: 2 })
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

  it('rejects every typed array and buffer that is not Float32 samples, and a fake with a length', async () => {
    const { model, transcriber } = services()
    registerVoiceIpc({ model, transcriber }, () => undefined)

    for (const bad of [
      new Float64Array(4),
      new Int16Array(4),
      new Uint8Array(4),
      new ArrayBuffer(16),
      Buffer.alloc(16),
      { length: 3 }
    ]) {
      await expect(invoke('hub:voice:transcribe', bad)).rejects.toThrow('Float32Array')
    }
    expect(transcriber.transcribe).not.toHaveBeenCalled()
  })

  it('accepts exactly the longest recording and rejects one sample more', async () => {
    const { model, transcriber } = services()
    registerVoiceIpc({ model, transcriber }, () => undefined)

    expect(await invoke('hub:voice:transcribe', new Float32Array(1_936_000))).toBe('hello')
    await expect(invoke('hub:voice:transcribe', new Float32Array(1_936_001))).rejects.toThrow('longer')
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

  it('retires the previous model only after a transcription with text, and still answers when that fails', async () => {
    const { model, transcriber } = services()
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    registerVoiceIpc({ model, transcriber }, () => undefined)
    const samples = new Float32Array([0.1])

    transcriber.transcribe.mockRejectedValueOnce(new Error('decode blew up'))
    await expect(invoke('hub:voice:transcribe', samples)).rejects.toThrow('decode blew up')
    transcriber.transcribe.mockResolvedValueOnce('')
    expect(await invoke('hub:voice:transcribe', samples)).toBe('')
    expect(model.removeRetired).not.toHaveBeenCalled()

    model.removeRetired.mockRejectedValueOnce(new Error('file in use'))
    expect(await invoke('hub:voice:transcribe', samples)).toBe('hello')
    expect(model.removeRetired).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(logged).toHaveBeenCalledOnce())
    logged.mockRestore()
  })

  it('prepares the recognizer when a recording starts', async () => {
    const { model, transcriber } = services()
    registerVoiceIpc({ model, transcriber }, () => undefined)

    await invoke('hub:voice:prepare')

    expect(transcriber.prepare).toHaveBeenCalledOnce()
    expect(transcriber.transcribe).not.toHaveBeenCalled()
  })
})
