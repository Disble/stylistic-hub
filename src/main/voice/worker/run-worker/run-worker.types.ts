import type { ModelFiles } from '../../model'
import type { WorkerReply, WorkerRequest } from '../../protocol'

/** The worker's end of the channel to the main process (an Electron `parentPort`). */
export interface WorkerPort {
  on(event: 'message', listener: (event: { data: WorkerRequest }) => void): unknown
  postMessage(reply: WorkerReply): void
}

/** A loaded recognizer: samples in, text out. */
export interface Recognizer {
  transcribe(samples: Float32Array): string
}

/** Loads the model from its files; throws when it cannot. */
export type RecognizerFactory = (files: ModelFiles, numThreads: number) => Recognizer
