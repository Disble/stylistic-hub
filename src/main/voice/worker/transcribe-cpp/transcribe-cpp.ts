import { join, sep } from 'node:path'
import { artifactDir, TranscribeModel } from 'transcribe-cpp'
import type { ModelFiles } from '../../model'
import type { Recognizer } from '../run-worker'

/** Native DLL loading, unlike Node's file access, cannot follow Electron's virtual asar paths. */
export async function createRecognizer(files: ModelFiles): Promise<Recognizer> {
  if (!files.speech) throw new Error('The speech model is missing.')
  const directory = artifactDir()
  const unpacked = directory.replace(`${sep}app.asar${sep}`, `${sep}app.asar.unpacked${sep}`)
  if (unpacked !== directory) process.env.TRANSCRIBE_LIBRARY = join(unpacked, 'transcribe.dll')
  const model = await TranscribeModel.load(files.speech)
  return {
    async transcribe(samples) {
      const result = await model.transcribe(samples, { timestamps: 'none' })
      return result.text.trim()
    }
  }
}
