import { FLUSH_TIMEOUT_MS, PROCESSOR_NAME, SAMPLE_RATE, WORKLET_URL } from './voice-capture.constants'
import { downsample, joinChunks, levelOf } from './voice-capture.helpers'
import type { VoiceCapture, VoiceCaptureOptions } from './voice-capture.types'

/**
 * Starts recording the default microphone: audio only, through an audio worklet that hands over mono samples.
 * The context asks for 16 kHz, which is what the speech model takes; if the browser records at another rate,
 * `stop` converts. Rejects with the browser's own error (`NotFoundError` when there is no microphone,
 * `NotAllowedError` when the permission is denied), which the caller maps to a message.
 */
export async function startVoiceCapture({ onLevel }: VoiceCaptureOptions): Promise<VoiceCapture> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } })
  const context = new AudioContext({ sampleRate: SAMPLE_RATE })
  const release = () => {
    stream.getTracks().forEach((track) => track.stop())
    void context.close()
  }
  try {
    await context.audioWorklet.addModule(WORKLET_URL)
  } catch (error) {
    release()
    throw error
  }
  const chunks: Float32Array[] = []
  let flushed: () => void = () => undefined
  const source = context.createMediaStreamSource(stream)
  const worklet = new AudioWorkletNode(context, PROCESSOR_NAME)
  // Muted, but connected, so the browser keeps the worklet running.
  const mute = context.createGain()
  mute.gain.value = 0
  worklet.port.onmessage = (event: MessageEvent<Float32Array | null>) => {
    if (event.data === null) return flushed()
    chunks.push(event.data)
    onLevel(levelOf(event.data))
  }
  source.connect(worklet).connect(mute).connect(context.destination)
  const stopAll = () => {
    worklet.port.onmessage = null
    source.disconnect()
    release()
  }
  return {
    async stop() {
      const arrived = new Promise<void>((resolve) => (flushed = resolve))
      worklet.port.postMessage('flush')
      await Promise.race([arrived, new Promise((resolve) => setTimeout(resolve, FLUSH_TIMEOUT_MS))])
      const rate = context.sampleRate
      stopAll()
      return downsample(joinChunks(chunks), rate, SAMPLE_RATE)
    },
    cancel: stopAll
  }
}
