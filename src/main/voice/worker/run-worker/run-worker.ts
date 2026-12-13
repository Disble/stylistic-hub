import type { Recognizer, RecognizerFactory, WorkerPort } from './run-worker.types'

import { describeError } from './run-worker.helpers'

/**
 * Serves the main process from inside the voice worker: loads the recognizer when asked to and turns each batch
 * of samples into text. It decodes one request at a time, in the order they arrive.
 */
export function runVoiceWorker(port: WorkerPort, createRecognizer: RecognizerFactory): void {
  let recognizer: Recognizer | undefined
  port.on('message', ({ data: request }) => {
    if (request.type === 'load') {
      try {
        recognizer = createRecognizer(request.files, request.numThreads)
        port.postMessage({ type: 'loaded' })
      } catch (error) {
        port.postMessage({ type: 'load-failed', message: describeError(error) })
      }
      return
    }
    try {
      if (!recognizer) throw new Error('The speech model is not loaded.')
      port.postMessage({ type: 'text', id: request.id, text: recognizer.transcribe(request.samples) })
    } catch (error) {
      port.postMessage({ type: 'failed', id: request.id, message: describeError(error) })
    }
  })
}
