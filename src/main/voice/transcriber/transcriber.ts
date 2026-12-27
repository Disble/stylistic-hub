import type { ModelFiles } from '../model'
import type { Pending, Session, Transcriber, TranscriberOptions } from './transcriber.types'

/**
 * Transcribes speech in a worker process, never in the main process: the model takes seconds to load and a
 * transcription runs for as long as the recording, and neither may freeze the hub. The worker starts
 * when a recording does, keeps the model in memory while it is used, and is stopped after `idleMs` without a
 * transcription.
 */
export function createTranscriber({ fork, files, idleMs }: TranscriberOptions): Transcriber {
  let session: Session | undefined
  let nextId = 0
  let idle: ReturnType<typeof setTimeout> | undefined

  const stop = () => {
    const running = session
    if (!running) return
    running.process.kill()
    running.end(new Error('The speech worker stopped.'))
  }

  /** Starts counting down to stopping the worker, once nothing is waiting on it. */
  const armIdle = () => {
    clearTimeout(idle)
    if (session && session.pending.size === 0) idle = setTimeout(stop, idleMs)
  }

  const start = (model: ModelFiles): Session => {
    const process = fork()
    const pending = new Map<number, Pending>()
    let loaded: Pick<Pending, 'reject'> & { resolve: () => void } = {
      resolve: () => undefined,
      reject: () => undefined
    }
    const ready = new Promise<void>((resolve, reject) => (loaded = { resolve, reject }))
    const own: Session = {
      process,
      ready,
      pending,
      end(error) {
        // A stopped worker exits a moment later; by then the timer may belong to the one that replaced it.
        if (session === own) {
          session = undefined
          clearTimeout(idle)
        }
        loaded.reject(error)
        for (const waiting of pending.values()) waiting.reject(error)
        pending.clear()
      }
    }
    process.on('message', (message) => {
      if (message.type === 'loaded') loaded.resolve()
      else if (message.type === 'load-failed') {
        process.kill()
        own.end(new Error(message.message))
      } else {
        const waiting = pending.get(message.id)
        pending.delete(message.id)
        if (message.type === 'text') waiting?.resolve(message.text)
        else waiting?.reject(new Error(message.message))
        armIdle()
      }
    })
    process.on('exit', () => own.end(new Error('The speech worker stopped.')))
    process.postMessage({ type: 'load', files: model })
    return own
  }

  /** The worker with the model loaded, started when none runs. */
  const open = async (): Promise<Session> => {
    const model = await files()
    if (!model) throw new Error('The speech model is not installed.')
    const running = (session ??= start(model))
    await running.ready
    return running
  }

  return {
    async prepare() {
      await open()
      armIdle()
    },
    async transcribe(samples) {
      const running = await open()
      clearTimeout(idle)
      const id = ++nextId
      return new Promise<string>((resolve, reject) => {
        running.pending.set(id, { resolve, reject })
        running.process.postMessage({ type: 'transcribe', id, samples })
      })
    },
    stop
  }
}
