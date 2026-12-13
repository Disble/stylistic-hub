import type { ModelFiles } from '../model'

/** What the main process asks of the voice worker. */
export type WorkerRequest =
  | { type: 'load'; files: ModelFiles; numThreads: number }
  | { type: 'transcribe'; id: number; samples: Float32Array }

/** What the voice worker answers; `id` ties a transcription's answer to its request. */
export type WorkerReply =
  | { type: 'loaded' }
  | { type: 'load-failed'; message: string }
  | { type: 'text'; id: number; text: string }
  | { type: 'failed'; id: number; message: string }
