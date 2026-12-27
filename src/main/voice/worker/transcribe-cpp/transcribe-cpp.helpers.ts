import type { VadSegment } from './transcribe-cpp.types'

/** The samples inside `segments`, in order; empty when nothing was said. */
export function keepSegments(samples: Float32Array, segments: readonly VadSegment[]): Float32Array {
  const kept = new Float32Array(
    segments.reduce((sum, { startSample, endSample }) => sum + endSample - startSample, 0)
  )
  let offset = 0
  for (const { startSample, endSample } of segments) {
    kept.set(samples.subarray(startSample, endSample), offset)
    offset += endSample - startSample
  }
  return kept
}
