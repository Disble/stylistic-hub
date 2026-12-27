// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VoiceStatus } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { startVoiceCapture } from '../voice-capture'
import { PiComposer } from './PiComposer'

vi.mock('../voice-capture', () => ({ startVoiceCapture: vi.fn() }))

/** The recording the stubbed microphone hands out. */
const capture = { stop: vi.fn(async () => new Float32Array([0.1, 0.2])), cancel: vi.fn() }

/** The level callback the composer gave the stubbed microphone. */
let onLevel: (level: number) => void = () => undefined

beforeEach(() => {
  capture.stop.mockClear()
  capture.cancel.mockClear()
  vi.mocked(startVoiceCapture)
    .mockReset()
    .mockImplementation(async (options) => {
      onLevel = options.onLevel
      return capture
    })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** Shows the composer over a hub with these voice calls, and returns what it sent. */
function open(voice: Partial<typeof window.hub.voice> = {}, ready: VoiceStatus = { state: 'ready' }) {
  window.hub = fakeHub({ voice: { status: async () => ready, ...voice } })
  const onSend = vi.fn()
  render(<PiComposer disabled={false} quote={undefined} onRemoveQuote={vi.fn()} onSend={onSend} />)
  return { onSend }
}

/** The message box. */
const box = () => screen.getByLabelText<HTMLTextAreaElement>('Message to Pi')

/** The microphone button, whatever state it is in. */
const mic = () => screen.getByRole('button', { name: /Dictate to Pi|Stop recording|Transcribing your/ })

/** Presses the microphone and waits until it is recording. */
async function startRecording() {
  fireEvent.click(mic())
  await screen.findByRole('button', { name: 'Stop recording and transcribe' })
}

describe('PiComposer voice input', () => {
  it('records on one press and, on the second, puts the transcript in the box without sending it', async () => {
    const transcribe = vi.fn(async () => ' make the dialogue shorter ')
    const { onSend } = open({ transcribe })

    await startRecording()
    expect(mic().getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('status').textContent).toContain('Recording')
    act(() => onLevel(0.5))
    expect(screen.getByRole('img', { name: 'Input level' })).toBeTruthy()

    fireEvent.click(mic())
    await waitFor(() => expect(box().value).toBe('make the dialogue shorter'))

    expect(transcribe).toHaveBeenCalledWith(new Float32Array([0.1, 0.2]))
    expect(capture.stop).toHaveBeenCalledOnce()
    expect(onSend).not.toHaveBeenCalled()
    expect(mic().getAttribute('aria-pressed')).toBe('false')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows the elapsed time, and stops by itself after 120 seconds', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
    open({ transcribe: async () => 'late words' })

    fireEvent.click(mic())
    await act(async () => void (await vi.advanceTimersByTimeAsync(1)))
    await act(async () => void (await vi.advanceTimersByTimeAsync(65_000)))
    expect(screen.getByText('1:05')).toBeTruthy()
    await act(async () => void (await vi.advanceTimersByTimeAsync(55_000)))

    expect(capture.stop).toHaveBeenCalledOnce()
    vi.useRealTimers()
    await waitFor(() => expect(box().value).toBe('late words'))
  })

  it('inserts the transcript at the caret, with a space where it would touch a word', async () => {
    open({ transcribe: async () => 'really' })
    fireEvent.change(box(), { target: { value: 'Make it short' } })
    box().setSelectionRange(7, 7)

    await startRecording()
    fireEvent.click(mic())

    await waitFor(() => expect(box().value).toBe('Make it really short'))
    expect(box().selectionStart).toBe('Make it really'.length)
  })

  it('discards the recording on Escape, without transcribing', async () => {
    const transcribe = vi.fn(async () => 'never')
    open({ transcribe })

    await startRecording()
    fireEvent.keyDown(window, { key: 'Escape' })

    await waitFor(() => expect(mic().getAttribute('aria-pressed')).toBe('false'))
    expect(capture.cancel).toHaveBeenCalledOnce()
    expect(transcribe).not.toHaveBeenCalled()
    expect(box().value).toBe('')
  })

  it('ends a recording the user leaves the screen with, also when the microphone is still opening', async () => {
    open()
    await startRecording()

    cleanup()

    expect(capture.cancel).toHaveBeenCalledOnce()

    let openMicrophone: () => void = () => undefined
    vi.mocked(startVoiceCapture).mockImplementation(
      () => new Promise((resolve) => (openMicrophone = () => resolve(capture)))
    )
    open()
    fireEvent.click(mic())
    await waitFor(() => expect(startVoiceCapture).toHaveBeenCalledTimes(2))

    cleanup()
    await act(async () => openMicrophone())

    expect(capture.cancel).toHaveBeenCalledTimes(2)
  })

  it('offers the one-time download first, and records once the model is ready', async () => {
    const statuses: ((status: VoiceStatus) => void)[] = []
    let finish: (status: VoiceStatus) => void = () => undefined
    const download = vi.fn(() => new Promise<VoiceStatus>((resolve) => (finish = resolve)))
    open(
      {
        download,
        onStatus: (listener) => (statuses.push(listener), () => undefined),
        transcribe: async () => 'hi'
      },
      { state: 'absent', totalBytes: 742_000_000 }
    )

    fireEvent.click(mic())
    expect(
      await screen.findByText('Voice runs on this computer. Download the speech model once (742 MB)?')
    ).toBeTruthy()
    expect(startVoiceCapture).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))
    await screen.findByText(/Downloading the speech model/)
    await waitFor(() => expect(statuses).toHaveLength(1))
    act(() => statuses[0]?.({ state: 'downloading', receivedBytes: 371_000_000, totalBytes: 742_000_000 }))
    expect(screen.getByText('Downloading the speech model: 371 of 742 MB')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0.5')
    await act(async () => finish({ state: 'ready' }))

    await screen.findByRole('button', { name: 'Stop recording and transcribe' })
    expect(startVoiceCapture).toHaveBeenCalledOnce()
  })

  it('lets the user decline the download, and cancel it or leave the screen while it runs', async () => {
    const cancelDownload = vi.fn(async () => undefined)
    let finish: (status: VoiceStatus) => void = () => undefined
    open(
      { download: () => new Promise<VoiceStatus>((resolve) => (finish = resolve)), cancelDownload },
      { state: 'absent', totalBytes: 742_000_000 }
    )

    fireEvent.click(mic())
    fireEvent.click(await screen.findByRole('button', { name: 'Not now' }))
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()

    fireEvent.click(mic())
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(cancelDownload).toHaveBeenCalledOnce()
    await act(async () => finish({ state: 'absent', totalBytes: 742_000_000 }))

    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())

    fireEvent.click(mic())
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))
    await screen.findByText(/Downloading the speech model/)
    cleanup()
    await act(async () => finish({ state: 'ready' }))
    expect(startVoiceCapture).not.toHaveBeenCalled()
  })

  it('joins a download that is already running', async () => {
    const download = vi.fn(async (): Promise<VoiceStatus> => ({ state: 'ready' }))
    open({ download }, { state: 'downloading', receivedBytes: 1, totalBytes: 2 })

    fireEvent.click(mic())

    await screen.findByRole('button', { name: 'Stop recording and transcribe' })
    expect(download).toHaveBeenCalledOnce()
  })

  it('asks again before retrying a download that failed earlier', async () => {
    const download = vi.fn(async (): Promise<VoiceStatus> => ({ state: 'ready' }))
    open({ download }, { state: 'failed', reason: 'offline', totalBytes: 742_000_000 })

    fireEvent.click(mic())

    await screen.findByText('Voice runs on this computer. Download the speech model once (742 MB)?')
    expect(download).not.toHaveBeenCalled()
  })

  it('prepares the model once the microphone records, and still transcribes when that fails', async () => {
    const prepare = vi.fn(async () => Promise.reject(new Error('no memory')))
    open({ prepare, transcribe: async () => 'still here' })

    await startRecording()
    expect(prepare).toHaveBeenCalledOnce()
    fireEvent.click(mic())

    await waitFor(() => expect(box().value).toBe('still here'))
  })

  it('does not load the model when the microphone cannot be opened', async () => {
    const prepare = vi.fn(async () => undefined)
    vi.mocked(startVoiceCapture).mockRejectedValueOnce(new DOMException('no', 'NotAllowedError'))
    open({ prepare })

    fireEvent.click(mic())

    await screen.findByRole('alert')
    expect(prepare).not.toHaveBeenCalled()
  })

  it('gets the graphics card ready after the download, before it records, even when that fails', async () => {
    let fail: (error: Error) => void = () => undefined
    const prepare = vi
      .fn(async () => undefined)
      .mockReturnValueOnce(new Promise((_, reject) => (fail = reject)))
    open({ prepare }, { state: 'absent', totalBytes: 742_000_000 })

    fireEvent.click(mic())
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))
    await screen.findByText('Preparing the speech model for this computer. This happens once…')
    fireEvent.click(mic())
    expect(startVoiceCapture).not.toHaveBeenCalled()
    await act(async () => fail(new Error('no memory')))

    await screen.findByRole('button', { name: 'Stop recording and transcribe' })
    expect(startVoiceCapture).toHaveBeenCalledOnce()
  })

  it('closes the offer on Escape', async () => {
    open({}, { state: 'absent', totalBytes: 742_000_000 })
    fireEvent.click(mic())
    await screen.findByRole('button', { name: 'Download' })

    fireEvent.keyDown(window, { key: 'Escape' })

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Download' })).toBeNull())
  })

  it.each([
    ['NotFoundError', 'No microphone could be opened.'],
    ['NotAllowedError', 'The microphone is blocked.'],
    ['NotReadableError', 'No microphone could be opened.']
  ])('says what to do when the microphone fails with %s', async (name, message) => {
    open()
    vi.mocked(startVoiceCapture).mockRejectedValue(new DOMException('x', name))

    fireEvent.click(mic())

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain(message)
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('says the download failed, with why, and tries again from the offer', async () => {
    open(
      {
        download: async () => ({
          state: 'failed',
          reason: 'speech.gguf answered HTTP 503.',
          totalBytes: 742_000_000
        })
      },
      { state: 'absent', totalBytes: 742_000_000 }
    )

    fireEvent.click(mic())
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('The speech model could not be downloaded.')
    expect(alert.textContent).toContain('Check your internet connection, then try again.')
    expect(alert.textContent).toContain('speech.gguf answered HTTP 503.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('button', { name: 'Download' })).toBeTruthy()
  })

  it('says the transcription failed, and keeps what the user had typed', async () => {
    open({
      transcribe: async () => {
        throw new Error('worker died')
      }
    })
    fireEvent.change(box(), { target: { value: 'typed text' } })

    await startRecording()
    fireEvent.click(mic())

    expect((await screen.findByRole('alert')).textContent).toContain('Transcription failed.')
    expect(box().value).toBe('typed text')
  })

  it('says when nothing was heard, and leaves the box alone', async () => {
    open({ transcribe: async () => '   ' })

    await startRecording()
    fireEvent.click(mic())

    expect((await screen.findByRole('alert')).textContent).toContain('Nothing was heard.')
    expect(box().value).toBe('')
  })

  it('is off while Pi is answering', () => {
    window.hub = fakeHub()
    render(<PiComposer disabled quote={undefined} onRemoveQuote={vi.fn()} onSend={vi.fn()} />)

    expect(mic().hasAttribute('disabled')).toBe(true)
  })

  it('ignores a second press while the first is still being answered', async () => {
    let answer: (status: VoiceStatus) => void = () => undefined
    open({ status: () => new Promise<VoiceStatus>((resolve) => (answer = resolve)) })

    fireEvent.click(mic())
    fireEvent.click(mic())
    await act(async () => answer({ state: 'ready' }))

    await screen.findByRole('button', { name: 'Stop recording and transcribe' })
    expect(startVoiceCapture).toHaveBeenCalledOnce()
  })

  it('shows the transcribing state while the text is being made, and the button waits', async () => {
    let finish: (text: string) => void = () => undefined
    open({ transcribe: () => new Promise<string>((resolve) => (finish = resolve)) })

    await startRecording()
    fireEvent.click(mic())

    expect(await screen.findByText('Transcribing…')).toBeTruthy()
    expect(mic().hasAttribute('disabled')).toBe(true)
    await act(async () => finish('done'))
    await waitFor(() => expect(box().value).toBe('done'))
  })
})
