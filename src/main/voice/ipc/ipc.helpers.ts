import { MAX_SAMPLES } from './ipc.constants'

/** The samples the renderer sent, or a rejection: the renderer is not trusted to send a well-formed recording. */
export function checkedSamples(value: unknown): Float32Array {
  if (!(value instanceof Float32Array)) throw new Error('A recording is a Float32Array of 16 kHz samples.')
  if (value.length > MAX_SAMPLES) throw new Error('The recording is longer than a recording can be.')
  return value
}
