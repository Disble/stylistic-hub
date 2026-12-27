import type { Recognizer, RecognizerFactory, WorkerPort } from './run-worker.types'

import type { WorkerRequest } from '../../protocol'
import { describeError } from './run-worker.helpers'

/**
 * Serves the main process from inside the voice worker: loads the recognizer when asked to and turns each batch
 * of samples into text. It decodes one request at a time, in the order they arrive.
 */
export function runVoiceWorker(port: WorkerPort, createRecognizer: RecognizerFactory): void {
  let recognizer: Recognizer | undefined
  const handle = async (request: WorkerRequest) => {
    if (request.type === 'load') {
      try {
        recognizer = await createRecognizer(request.files)
        port.postMessage({ type: 'loaded' })
      } catch (error) {
        port.postMessage({ type: 'load-failed', message: describeError(error) })
      }
      return
    }
    try {
      if (!recognizer) throw new Error('The speech model is not loaded.')
      port.postMessage({ type: 'text', id: request.id, text: await recognizer.transcribe(request.samples) })
    } catch (error) {
      port.postMessage({ type: 'failed', id: request.id, message: describeError(error) })
    }
  }
  // A native model can run only one request at a time, even when multiple messages arrive in one turn.
  let queued = Promise.resolve()
  port.on('message', ({ data }) => {
    queued = queued.then(() => handle(data))
  })
}
