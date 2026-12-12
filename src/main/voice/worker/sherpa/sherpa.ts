import sherpa from 'sherpa-onnx-node'
import type { ModelFiles } from '../../model'
import { VOICE_SAMPLE_RATE } from '../../protocol'
import type { Recognizer } from '../run-worker'

/** Builds sherpa-onnx's offline recognizer for the Parakeet TDT transducer from the model's files. */
export function createSherpaRecognizer(files: ModelFiles, numThreads: number): Recognizer {
  const recognizer = new sherpa.OfflineRecognizer({
    featConfig: { sampleRate: VOICE_SAMPLE_RATE, featureDim: 80 },
    modelConfig: {
      transducer: { encoder: files.encoder, decoder: files.decoder, joiner: files.joiner },
      tokens: files.tokens,
      numThreads,
      provider: 'cpu',
      debug: 0,
      modelType: 'nemo_transducer'
    }
  })
  return {
    transcribe(samples) {
      const stream = recognizer.createStream()
      stream.acceptWaveform({ samples, sampleRate: VOICE_SAMPLE_RATE })
      recognizer.decode(stream)
      return recognizer.getResult(stream).text.trim()
    }
  }
}
