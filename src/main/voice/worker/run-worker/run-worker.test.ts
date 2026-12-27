import { describe, expect, it, vi } from 'vitest'
import type { WorkerReply, WorkerRequest } from '../../protocol'
import { runVoiceWorker } from './run-worker'
import type { WorkerPort } from './run-worker.types'

/** The model files the worker is asked to load. */
const FILES = { speech: 'speech.gguf' }

/** A channel the test sends requests into and reads the replies of. */
function channel() {
  const replies: WorkerReply[] = []
  let listener: (event: { data: WorkerRequest }) => void = () => undefined
  const port: WorkerPort = {
    on: (_event, next) => void (listener = next),
    postMessage: (reply) => void replies.push(reply)
  }
  return { port, replies, send: (data: WorkerRequest) => listener({ data }) }
}

describe('runVoiceWorker', () => {
  it('loads the recognizer from its logical files, then serializes asynchronous requests', async () => {
    const { port, replies, send } = channel()
    let finish!: (text: string) => void
    const first = new Promise<string>((resolve) => (finish = resolve))
    const transcribe = vi.fn().mockReturnValueOnce(first).mockResolvedValue('second')
    const factory = vi.fn(async () => ({ transcribe }))
    runVoiceWorker(port, factory)
    const samples = new Float32Array([0.5])

    send({ type: 'load', files: FILES })
    send({ type: 'transcribe', id: 7, samples })

    send({ type: 'transcribe', id: 8, samples })
    await new Promise((resolve) => setImmediate(resolve))
    expect(factory).toHaveBeenCalledWith(FILES)
    expect(transcribe).toHaveBeenCalledTimes(1)
    expect(replies).toEqual([{ type: 'loaded' }])
    finish('hello world')
    await new Promise((resolve) => setImmediate(resolve))
    expect(transcribe).toHaveBeenCalledWith(samples)
    expect(replies).toEqual([
      { type: 'loaded' },
      { type: 'text', id: 7, text: 'hello world' },
      { type: 'text', id: 8, text: 'second' }
    ])
  })

  it('reports a model that cannot load, and a transcription asked for before it loaded', async () => {
    const { port, replies, send } = channel()
    runVoiceWorker(port, async () => {
      throw new Error('bad model')
    })

    send({ type: 'load', files: FILES })
    send({ type: 'transcribe', id: 1, samples: new Float32Array(1) })

    await new Promise((resolve) => setImmediate(resolve))
    expect(replies).toEqual([
      { type: 'load-failed', message: 'bad model' },
      { type: 'failed', id: 1, message: 'The speech model is not loaded.' }
    ])
  })

  it('reports a decode that throws, whatever it throws, and keeps serving', async () => {
    const { port, replies, send } = channel()
    const transcribe = vi.fn().mockRejectedValueOnce('native crash').mockResolvedValue('ok')
    runVoiceWorker(port, async () => ({ transcribe }))
    send({ type: 'load', files: FILES })

    send({ type: 'transcribe', id: 1, samples: new Float32Array(1) })
    send({ type: 'transcribe', id: 2, samples: new Float32Array(1) })

    await new Promise((resolve) => setImmediate(resolve))
    expect(replies.slice(1)).toEqual([
      { type: 'failed', id: 1, message: 'native crash' },
      { type: 'text', id: 2, text: 'ok' }
    ])
  })
})
