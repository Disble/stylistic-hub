import type { AnalysisProgress } from '../analysis'
import { rank } from './analysis-progress.helpers'

/**
 * Where each running part of each analysis is, in memory: it is live UX, never worth storing, and
 * the workflow and the API run in one process. The analysis as a whole is as far as its least
 * advanced running part.
 */
export class ProgressTracker<T = AnalysisProgress> {
  /** Each analysis's running parts, keyed by chunk and part. */
  private readonly analyses = new Map<string, Map<string, T>>()

  /**
   * `compare` orders the parts of one analysis; the default is the analysis progress order, and a
   * caller with other values (inquiry steps) passes its own comparison.
   */
  constructor(
    private readonly compare: (first: T, second: T) => number = (first, second) =>
      rank(first as unknown as AnalysisProgress) - rank(second as unknown as AnalysisProgress)
  ) {}

  /** Records where a part is now. */
  set(analysisId: string, chunkId: string, part: number, progress: T): void {
    const parts = this.analyses.get(analysisId) ?? new Map<string, T>()
    parts.set(`${chunkId}/${part}`, progress)
    this.analyses.set(analysisId, parts)
  }

  /** Forgets a part that saved or failed. */
  clear(analysisId: string, chunkId: string, part: number): void {
    const parts = this.analyses.get(analysisId)
    parts?.delete(`${chunkId}/${part}`)
    if (parts?.size === 0) this.analyses.delete(analysisId)
  }

  /** Forgets every part of an analysis that ended. */
  clearAll(analysisId: string): void {
    this.analyses.delete(analysisId)
  }

  /** The least advanced running part; null when none runs. */
  of(analysisId: string): T | null {
    let least: T | null = null
    for (const progress of this.analyses.get(analysisId)?.values() ?? []) {
      if (least === null || this.compare(progress, least) < 0) least = progress
    }
    return least
  }
}
