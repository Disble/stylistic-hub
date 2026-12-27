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
    'hub:voice:prepare': () => transcriber.prepare(),
    'hub:voice:transcribe': async (pcm) => {
      const samples = checkedSamples(pcm)
      // Nothing was said; the recognizer is not asked to decode no audio.
      if (samples.length === 0) return ''
      const text = await transcriber.transcribe(samples)
      // Text proves the pinned model works here, so the ones it replaced can go; the writer does not wait for it.
      if (text !== '')
        void model
          .removeRetired()
          .catch((error: unknown) => console.error('Could not delete the previous speech model:', error))
      return text
    }
  }
  for (const [channel, call] of Object.entries(calls))
    ipcMain.handle(channel, (_event, payload) => call(payload))
}
