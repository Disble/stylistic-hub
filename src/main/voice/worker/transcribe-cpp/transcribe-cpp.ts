import { join, sep } from 'node:path'
import { artifactDir, TranscribeModel } from 'transcribe-cpp'
import type { ModelFiles } from '../../model'
import type { Recognizer } from '../run-worker'
import { VAD_OPTIONS } from './transcribe-cpp.constants'
import { keepSegments } from './transcribe-cpp.helpers'

/** Native DLL loading, unlike Node's file access, cannot follow Electron's virtual asar paths. */
export async function createRecognizer(files: ModelFiles): Promise<Recognizer> {
  if (!files.speech || !files.vad) throw new Error('The speech model is missing.')
  const directory = artifactDir()
  const unpacked = directory.replace(`${sep}app.asar${sep}`, `${sep}app.asar.unpacked${sep}`)
  if (unpacked !== directory) process.env.TRANSCRIBE_LIBRARY = join(unpacked, 'transcribe.dll')
  const model = await TranscribeModel.load(files.speech)
  const vad = (await TranscribeModel.load(files.vad, { backend: 'cpu' })).createVadSession()
  return {
    async transcribe(samples) {
      const speech = keepSegments(samples, (await vad.run(samples, VAD_OPTIONS)).segments)
      if (speech.length === 0) return ''
      const result = await model.transcribe(speech, { timestamps: 'none' })
      return result.text.trim()
    }
  }
}
