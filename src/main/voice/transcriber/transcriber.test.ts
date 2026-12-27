import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ModelFiles } from '../model'
import type { WorkerReply, WorkerRequest } from '../protocol'
import { createTranscriber } from './transcriber'
import { IDLE_MS } from './transcriber.constants'
import type { WorkerProcess } from './transcriber.types'

/** The model files the transcriber hands to the worker. */
const FILES: ModelFiles = { speech: 'speech.gguf' }

/** A worker process the test drives: it records what it was asked and answers on demand. */
function fakeWorker() {
  const sent: WorkerRequest[] = []
  let onMessage: (message: WorkerReply) => void = () => undefined
  let onExit: (code: number) => void = () => undefined
  const process: WorkerProcess = {
    postMessage: (message) => void sent.push(message),
    on(event: 'message' | 'exit', listener: never) {
      if (event === 'message') onMessage = listener
      else onExit = listener
      return process
    },
    kill: vi.fn(() => true)
  }
  return {
    process,
    sent,
    reply: (message: WorkerReply) => onMessage(message),
    exit: (code: number) => onExit(code)
  }
}

/** Lets the transcriber's pending promises run. */
const settle = () => new Promise<void>((resolve) => setImmediate(resolve))

beforeEach(() => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => vi.useRealTimers())

describe('createTranscriber', () => {
  it('rejects while the model is not installed and starts no worker', async () => {
    const fork = vi.fn()
    const transcriber = createTranscriber({ fork, files: async () => undefined, idleMs: 1000 })

    await expect(transcriber.transcribe(new Float32Array(1))).rejects.toThrow('not installed')
    expect(fork).not.toHaveBeenCalled()
  })

  it('loads the model once and answers each transcription with its own text', async () => {
    const worker = fakeWorker()
    const fork = vi.fn(() => worker.process)
    const transcriber = createTranscriber({ fork, files: async () => FILES, idleMs: 1000 })
    const samples = new Float32Array([0.1, 0.2])

    const first = transcriber.transcribe(samples)
    await settle()
    expect(worker.sent).toEqual([{ type: 'load', files: FILES }])
    worker.reply({ type: 'loaded' })
    await settle()
    expect(worker.sent[1]).toEqual({ type: 'transcribe', id: 1, samples })
    worker.reply({ type: 'text', id: 1, text: 'hello there' })
    expect(await first).toBe('hello there')

    const second = transcriber.transcribe(samples)
    await settle()
    worker.reply({ type: 'text', id: 2, text: 'again' })
    expect(await second).toBe('again')
    expect(fork).toHaveBeenCalledTimes(1)
    expect(worker.sent.filter((m) => m.type === 'load')).toHaveLength(1)
  })

  it('rejects a transcription the worker failed and keeps the worker for the next one', async () => {
    const worker = fakeWorker()
    const transcriber = createTranscriber({
      fork: () => worker.process,
      files: async () => FILES,
      idleMs: 1000
    })

    const failing = transcriber.transcribe(new Float32Array(1))
    await settle()
    worker.reply({ type: 'loaded' })
    await settle()
    worker.reply({ type: 'failed', id: 1, message: 'decode blew up' })

    await expect(failing).rejects.toThrow('decode blew up')
    expect(worker.process.kill).not.toHaveBeenCalled()
  })

  it('rejects and stops the worker when the model cannot be loaded, and loads again next time', async () => {
    const first = fakeWorker()
    const second = fakeWorker()
    const workers = [first, second]
    const fork = vi.fn(() => (workers.shift() as ReturnType<typeof fakeWorker>).process)
    const transcriber = createTranscriber({ fork, files: async () => FILES, idleMs: 1000 })

    const failing = transcriber.transcribe(new Float32Array(1))
    await settle()
    first.reply({ type: 'load-failed', message: 'bad model' })

    await expect(failing).rejects.toThrow('bad model')
    expect(first.process.kill).toHaveBeenCalled()
    const retry = transcriber.transcribe(new Float32Array(1))
    await settle()
    second.reply({ type: 'loaded' })
    await settle()
    second.reply({ type: 'text', id: 1, text: 'second time' })
    expect(await retry).toBe('second time')
    expect(fork).toHaveBeenCalledTimes(2)
  })

  it('rejects what was pending when the worker dies, and starts a new one next time', async () => {
    const first = fakeWorker()
    const second = fakeWorker()
    const workers = [first, second]
    const fork = vi.fn(() => (workers.shift() as ReturnType<typeof fakeWorker>).process)
    const transcriber = createTranscriber({ fork, files: async () => FILES, idleMs: 1000 })

    const lost = transcriber.transcribe(new Float32Array(1))
    await settle()
    first.reply({ type: 'loaded' })
    await settle()
    first.exit(1)

    await expect(lost).rejects.toThrow('stopped')
    const next = transcriber.transcribe(new Float32Array(1))
    await settle()
    second.reply({ type: 'loaded' })
    await settle()
    second.reply({ type: 'text', id: 2, text: 'back' })
    expect(await next).toBe('back')
  })

  it('rejects when the worker exits before it loaded', async () => {
    const worker = fakeWorker()
    const transcriber = createTranscriber({
      fork: () => worker.process,
      files: async () => FILES,
      idleMs: 1000
    })

    const lost = transcriber.transcribe(new Float32Array(1))
    await settle()
    worker.exit(1)

    await expect(lost).rejects.toThrow('stopped')
  })

  it('stops the worker after it has been idle, and not while a transcription runs', async () => {
    const worker = fakeWorker()
    const transcriber = createTranscriber({
      fork: () => worker.process,
      files: async () => FILES,
      idleMs: IDLE_MS
    })

    const done = transcriber.transcribe(new Float32Array(1))
    await settle()
    worker.reply({ type: 'loaded' })
    await settle()
    vi.advanceTimersByTime(6 * 60_000)
    expect(worker.process.kill).not.toHaveBeenCalled()
    worker.reply({ type: 'text', id: 1, text: 'x' })
    await done

    vi.advanceTimersByTime(5 * 60_000 - 1)
    expect(worker.process.kill).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(worker.process.kill).toHaveBeenCalledTimes(1)
  })

  it('stops the worker on demand and does nothing when none runs', async () => {
    const worker = fakeWorker()
    const transcriber = createTranscriber({
      fork: () => worker.process,
      files: async () => FILES,
      idleMs: 1000
    })
    transcriber.stop()

    const lost = transcriber.transcribe(new Float32Array(1))
    await settle()
    transcriber.stop()

    await expect(lost).rejects.toThrow('stopped')
    expect(worker.process.kill).toHaveBeenCalledTimes(1)
  })

  it('loads the model ahead of the recording, once, and the transcription uses that worker', async () => {
    const worker = fakeWorker()
    const fork = vi.fn(() => worker.process)
    const transcriber = createTranscriber({ fork, files: async () => FILES, idleMs: 1000 })

    const prepared = transcriber.prepare()
    const text = transcriber.transcribe(new Float32Array(1))
    await settle()
    expect(worker.sent).toEqual([{ type: 'load', files: FILES }])
    worker.reply({ type: 'loaded' })
    await prepared
    await settle()
    vi.advanceTimersByTime(5000)
    expect(worker.process.kill).not.toHaveBeenCalled()
    worker.reply({ type: 'text', id: 1, text: 'ready early' })

    expect(await text).toBe('ready early')
    expect(fork).toHaveBeenCalledOnce()
  })

  it('stops a worker that was prepared for a recording the writer discarded', async () => {
    const worker = fakeWorker()
    const transcriber = createTranscriber({
      fork: () => worker.process,
      files: async () => FILES,
      idleMs: 1000
    })

    const prepared = transcriber.prepare()
    await settle()
    worker.reply({ type: 'loaded' })
    await prepared

    vi.advanceTimersByTime(999)
    expect(worker.process.kill).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(worker.process.kill).toHaveBeenCalledOnce()
  })

  it('transcribes with a new worker after preparing one failed', async () => {
    const workers = [fakeWorker(), fakeWorker()] as const
    const fork = vi.fn().mockReturnValueOnce(workers[0].process).mockReturnValueOnce(workers[1].process)
    const transcriber = createTranscriber({ fork, files: async () => FILES, idleMs: 1000 })

    const prepared = transcriber.prepare()
    await settle()
    workers[0].reply({ type: 'load-failed', message: 'bad model' })
    await expect(prepared).rejects.toThrow('bad model')

    const text = transcriber.transcribe(new Float32Array(1))
    await settle()
    workers[1].reply({ type: 'loaded' })
    await settle()
    workers[1].reply({ type: 'text', id: 1, text: 'recovered' })
    expect(await text).toBe('recovered')
  })

  it('still stops the replacement worker when the failed one exits late', async () => {
    const first = fakeWorker()
    const second = fakeWorker()
    const fork = vi.fn().mockReturnValueOnce(first.process).mockReturnValueOnce(second.process)
    const transcriber = createTranscriber({ fork, files: async () => FILES, idleMs: 1000 })

    const failed = transcriber.prepare()
    await settle()
    first.reply({ type: 'load-failed', message: 'bad model' })
    await expect(failed).rejects.toThrow('bad model')
    const retry = transcriber.prepare()
    await settle()
    second.reply({ type: 'loaded' })
    await retry
    first.exit(1)

    vi.advanceTimersByTime(1000)
    expect(second.process.kill).toHaveBeenCalledOnce()
  })
})
