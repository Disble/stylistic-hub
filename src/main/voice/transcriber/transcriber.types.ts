import type { ModelFiles } from '../model'
import type { WorkerReply, WorkerRequest } from '../protocol'

/** The part of an Electron utility process the transcriber uses. */
export interface WorkerProcess {
  postMessage(message: WorkerRequest): void
  on(event: 'message', listener: (message: WorkerReply) => void): unknown
  on(event: 'exit', listener: (code: number) => void): unknown
  kill(): boolean
}

/** What the transcriber takes. */
export interface TranscriberOptions {
  /** Starts the voice worker: a utility process, never the main process. */
  fork: () => WorkerProcess
  /** The installed model's files, or undefined while it is not installed. */
  files: () => Promise<ModelFiles | undefined>
  /** The worker, and the model it holds in memory, is stopped after this long without a transcription. */
  idleMs: number
}

/** Turns speech into text on this computer. */
export interface Transcriber {
  /** Starts the worker and loads the model, so a recording under way finds it ready; rejects when it cannot. */
  prepare(): Promise<void>
  /** Transcribes 16 kHz mono samples; rejects when the model is missing, the worker fails or it exits. */
  transcribe(samples: Float32Array): Promise<string>
  /** Stops the worker if one is running. */
  stop(): void
}

/** A transcription waiting for its worker's answer. */
export interface Pending {
  resolve: (text: string) => void
  reject: (error: Error) => void
}

/** One run of the worker: the process, whether the model loaded, and the transcriptions it owes. */
export interface Session {
  process: WorkerProcess
  ready: Promise<void>
  pending: Map<number, Pending>
  /** Ends the run: whatever it still owes fails with `error`. */
  end: (error: Error) => void
}
