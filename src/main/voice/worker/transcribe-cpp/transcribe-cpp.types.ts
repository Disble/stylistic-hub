/** A stretch of speech, as sample positions: the first one kept and the first one after it. */
export interface VadSegment {
  startSample: number
  endSample: number
}
