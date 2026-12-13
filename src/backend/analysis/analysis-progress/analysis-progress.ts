import type { AnalysisProgress } from '../analysis'
import { rank } from './analysis-progress.helpers'

/**
 * Where each running part of each analysis is, in memory: it is live UX, never worth storing, and
 * the workflow and the API run in one process. The analysis as a whole is as far as its least
 * advanced running part.
 */
export class ProgressTracker {
  /** Each analysis's running parts, keyed by chunk and part. */
  private readonly analyses = new Map<string, Map<string, AnalysisProgress>>()

  /** Records where a part is now. */
  set(analysisId: string, chunkId: string, part: number, progress: AnalysisProgress): void {
    const parts = this.analyses.get(analysisId) ?? new Map<string, AnalysisProgress>()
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
  of(analysisId: string): AnalysisProgress | null {
    let least: AnalysisProgress | null = null
    for (const progress of this.analyses.get(analysisId)?.values() ?? []) {
      if (least === null || rank(progress) < rank(least)) least = progress
    }
    return least
  }
}
