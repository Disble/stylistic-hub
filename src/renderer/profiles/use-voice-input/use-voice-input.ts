import { useEffect, useRef, useState } from 'react'
import { useLatest } from '../use-latest'
import { startVoiceCapture, type VoiceCapture } from '../voice-capture'
import { MAX_RECORDING_MS, TICK_MS, WAVE_BARS } from './use-voice-input.constants'
import { problemOf } from './use-voice-input.helpers'
import type { UseVoiceInputOptions, VoiceInput, VoicePhase, VoiceProblem } from './use-voice-input.types'

/**
 * Drives dictation into the message box: a click records, a second click (or 120 seconds) stops and
 * transcribes on this computer, and the text goes to `onTranscript`. The speech model is downloaded the first
 * time, after the user agrees. Nothing is stored: the recording lives in memory until it is transcribed.
 */
export function useVoiceInput({ onTranscript }: UseVoiceInputOptions): VoiceInput {
  const [phase, setPhase] = useState<VoicePhase>({ kind: 'idle' })
  const [levels, setLevels] = useState<number[]>([])
  const [elapsedMs, setElapsedMs] = useState(0)
  const capture = useRef<VoiceCapture>(undefined)
  const timers = useRef<{ tick?: ReturnType<typeof setInterval>; limit?: ReturnType<typeof setTimeout> }>({})
  /** True while a click is being answered, so a second click cannot start a second recording. */
  const busy = useRef(false)
  /** True once the user left the screen: a microphone opened from then on would record with nothing shown. */
  const left = useRef(false)
  const transcript = useLatest(onTranscript)

  const stopTimers = () => {
    clearInterval(timers.current.tick)
    clearTimeout(timers.current.limit)
  }
  const fail = (problem: VoiceProblem, reason?: string) => setPhase({ kind: 'error', problem, reason })

  const finish = async () => {
    const active = capture.current
    if (!active) return
    capture.current = undefined
    stopTimers()
    setPhase({ kind: 'transcribing' })
    try {
      const text = (await window.hub.voice.transcribe(await active.stop())).trim()
      if (text === '') return fail('no-speech')
      transcript.current(text)
      setPhase({ kind: 'idle' })
    } catch {
      fail('transcription-failed')
    }
  }

  const record = async () => {
    if (left.current) return
    let opened: VoiceCapture
    try {
      opened = await startVoiceCapture({
        onLevel: (level) => setLevels((previous) => [...previous.slice(1 - WAVE_BARS), level])
      })
    } catch (error) {
      return fail(problemOf(error))
    }
    if (left.current) return opened.cancel()
    capture.current = opened
    const began = Date.now()
    setLevels([])
    setElapsedMs(0)
    setPhase({ kind: 'recording' })
    // Loads the model while the writer speaks. A failure shows when the recording is transcribed, which tries again.
    window.hub.voice.prepare().catch(() => undefined)
    timers.current = {
      tick: setInterval(() => setElapsedMs(Date.now() - began), TICK_MS),
      limit: setTimeout(() => void finish(), MAX_RECORDING_MS)
    }
  }

  const download = async () => {
    setPhase({ kind: 'downloading', receivedBytes: 0, totalBytes: 0 })
    const result = await window.hub.voice.download()
    if (result.state === 'ready') {
      setPhase({ kind: 'preparing' })
      await window.hub.voice.prepare().catch(() => undefined)
      return record()
    }
    if (result.state === 'failed') return fail('download-failed', result.reason)
    setPhase({ kind: 'idle' })
  }

  const toggle = async () => {
    if (phase.kind === 'recording') return finish()
    if (busy.current || ['preparing', 'transcribing', 'downloading'].includes(phase.kind)) return
    busy.current = true
    try {
      const model = await window.hub.voice.status()
      if (model.state === 'ready') await record()
      else if (model.state === 'downloading') await download()
      else setPhase({ kind: 'offer', totalBytes: model.totalBytes })
    } finally {
      busy.current = false
    }
  }

  const cancel = () => {
    if (phase.kind === 'recording') {
      capture.current?.cancel()
      capture.current = undefined
      stopTimers()
    }
    if (phase.kind === 'recording' || phase.kind === 'offer' || phase.kind === 'error')
      setPhase({ kind: 'idle' })
  }
  const cancelRef = useLatest(cancel)

  // The model's download reports its bytes while the strip shows them.
  useEffect(() => {
    if (phase.kind !== 'downloading') return
    return window.hub.voice.onStatus((status) => {
      if (status.state !== 'downloading') return
      setPhase((current) =>
        current.kind === 'downloading'
          ? { kind: 'downloading', receivedBytes: status.receivedBytes, totalBytes: status.totalBytes }
          : current
      )
    })
  }, [phase.kind])

  // Esc cancels the recording and closes the offer or the error, wherever the focus is.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancelRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cancelRef])

  // Leaving the screen ends a recording the user never finished.
  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
      capture.current?.cancel()
      clearInterval(timers.current.tick)
      clearTimeout(timers.current.limit)
    }
  }, [])

  return {
    phase,
    levels,
    elapsedMs,
    toggle: () => void toggle(),
    cancel,
    download: () => void download(),
    cancelDownload: () => void window.hub.voice.cancelDownload(),
    dismiss: () => setPhase({ kind: 'idle' })
  }
}
