import { ipcMain, type WebContents } from 'electron'
import { checkedSamples } from './ipc.helpers'
import type { VoiceServices } from './ipc.types'

/** Serves Pi's voice input: the model's status and one-time download, and the transcription of a recording. */
export function registerVoiceIpc(
  { model, transcriber }: VoiceServices,
  getContents: () => WebContents | undefined
) {
  model.onStatus((status) => getContents()?.send('hub:voice-status', status))
  const calls: Record<string, (payload: unknown) => unknown> = {
    'hub:voice:status': () => model.status(),
    'hub:voice:download': () => model.download(),
    'hub:voice:cancel-download': () => model.cancel(),
    'hub:voice:transcribe': async (pcm) => {
      const samples = checkedSamples(pcm)
      // Nothing was said; the recognizer is not asked to decode no audio.
      return samples.length === 0 ? '' : transcriber.transcribe(samples)
    }
  }
  for (const [channel, call] of Object.entries(calls))
    ipcMain.handle(channel, (_event, payload) => call(payload))
}
