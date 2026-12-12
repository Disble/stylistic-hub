import { LEVEL_GAIN } from './voice-capture.constants'

/** Converts samples recorded at `fromRate` to `toRate` by averaging the samples each output sample covers. */
export function downsample(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return input
  const ratio = fromRate / toRate
  const output = new Float32Array(Math.floor(input.length / ratio))
  for (let i = 0; i < output.length; i++) {
    const start = Math.floor(i * ratio)
    const end = Math.max(start + 1, Math.min(input.length, Math.floor((i + 1) * ratio)))
    let sum = 0
    for (let j = start; j < end; j++) sum += input[j] ?? 0
    output[i] = sum / (end - start)
  }
  return output
}

/** How loud a chunk is, from 0 (silence) to 1: its root mean square, scaled so ordinary speech fills the meter. */
export function levelOf(chunk: Float32Array): number {
  if (chunk.length === 0) return 0
  let sum = 0
  for (const sample of chunk) sum += sample * sample
  return Math.min(1, Math.sqrt(sum / chunk.length) * LEVEL_GAIN)
}

/** One array holding the chunks in order. */
export function joinChunks(chunks: Float32Array[]): Float32Array {
  const joined = new Float32Array(chunks.reduce((length, chunk) => length + chunk.length, 0))
  let offset = 0
  for (const chunk of chunks) {
    joined.set(chunk, offset)
    offset += chunk.length
  }
  return joined
}
