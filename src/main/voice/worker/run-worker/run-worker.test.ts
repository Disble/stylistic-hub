import { describe, expect, it, vi } from 'vitest'
import type { WorkerReply, WorkerRequest } from '../../protocol'
import { runVoiceWorker } from './run-worker'
import type { WorkerPort } from './run-worker.types'

/** The model files the worker is asked to load. */
const FILES = { encoder: 'e', decoder: 'd', joiner: 'j', tokens: 't' }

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
  it('loads the recognizer with the files and threads it was given, then transcribes with it', () => {
    const { port, replies, send } = channel()
    const transcribe = vi.fn(() => 'hello world')
    const factory = vi.fn(() => ({ transcribe }))
    runVoiceWorker(port, factory)
    const samples = new Float32Array([0.5])

    send({ type: 'load', files: FILES, numThreads: 2 })
    send({ type: 'transcribe', id: 7, samples })

    expect(factory).toHaveBeenCalledWith(FILES, 2)
    expect(transcribe).toHaveBeenCalledWith(samples)
    expect(replies).toEqual([{ type: 'loaded' }, { type: 'text', id: 7, text: 'hello world' }])
  })

  it('reports a model that cannot load, and a transcription asked for before it loaded', () => {
    const { port, replies, send } = channel()
    runVoiceWorker(port, () => {
      throw new Error('bad onnx')
    })

    send({ type: 'load', files: FILES, numThreads: 2 })
    send({ type: 'transcribe', id: 1, samples: new Float32Array(1) })

    expect(replies).toEqual([
      { type: 'load-failed', message: 'bad onnx' },
      { type: 'failed', id: 1, message: 'The speech model is not loaded.' }
    ])
  })

  it('reports a decode that throws, whatever it throws, and keeps serving', () => {
    const { port, replies, send } = channel()
    const transcribe = vi
      .fn<(samples: Float32Array) => string>()
      .mockImplementationOnce(() => {
        throw 'native crash'
      })
      .mockReturnValue('ok')
    runVoiceWorker(port, () => ({ transcribe }))
    send({ type: 'load', files: FILES, numThreads: 1 })

    send({ type: 'transcribe', id: 1, samples: new Float32Array(1) })
    send({ type: 'transcribe', id: 2, samples: new Float32Array(1) })

    expect(replies.slice(1)).toEqual([
      { type: 'failed', id: 1, message: 'native crash' },
      { type: 'text', id: 2, text: 'ok' }
    ])
  })
})
