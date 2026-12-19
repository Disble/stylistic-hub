/** The labels under the scale of the timeline: the start, each quarter of the analysis and its end, in seconds. */
export function ticksOf(totalMs: number): string[] {
  return [0, 1, 2, 3, 4].map((quarter) => `${Math.round((totalMs * quarter) / 4 / 1000)} s`)
}

/** Where a bar goes on the track, as shares of the analysis; an analysis that took no time fills the track. */
export function barOf(
  offsetMs: number,
  durationMs: number,
  totalMs: number
): { left: string; width: string } {
  if (totalMs === 0) return { left: '0%', width: '100%' }
  return {
    left: `${((offsetMs / totalMs) * 100).toFixed(2)}%`,
    width: `${((durationMs / totalMs) * 100).toFixed(2)}%`
  }
}
