import { randomUUID } from 'node:crypto'
import type { Analysis } from '../analysis'
import { ANALYSIS_WORKFLOW, type AnalysisInput } from '../analysis-workflow'
import { messageOf, Problem } from '../errors'
import { splitIntoParts } from '../parts'
import { NO_MODEL } from './analysis-service.constants'
import type { AnalysisRequest, AnalysisServiceDeps, Readiness } from './analysis-service.types'

/** Starts, reads and cancels analyses; the API's only way in to them. */
export function createAnalysisService({ documents, analyses, engine, model }: AnalysisServiceDeps) {
  /** Whether a model is chosen, which every correction needs. */
  async function readiness(): Promise<Readiness> {
    const chosen = await model()
    return chosen ? { ready: true, model: chosen } : { ready: false, reason: NO_MODEL }
  }

  /**
   * Fails an analysis whose run stopped without settling it, so it never stays running. One with no
   * run yet is still being started.
   */
  async function reconcile(analysis: Analysis): Promise<Analysis> {
    if (analysis.status !== 'running') return analysis
    const runId = analyses.runId(analysis.id)
    if (!runId) return analysis
    const run = await engine.get(runId)
    if (run && run.status !== 'failed' && run.status !== 'canceled') return analysis
    analyses.fail(analysis.id, run?.error ?? 'The analysis stopped before it finished.')
    return analyses.get(analysis.id) as Analysis
  }

  return {
    readiness,

    async start(documentId: string, { genre, title, chunks }: AnalysisRequest): Promise<Analysis> {
      if (!(await readiness()).ready) throw new Problem('no_model', NO_MODEL)
      documents.resolve({ documentKey: documentId, genre, ...(title !== undefined && { title }) })
      const split = chunks.map((chunk) => ({ id: chunk.id, parts: splitIntoParts(chunk.text) }))
      const id = randomUUID()
      const created = analyses.create({
        id,
        documentId,
        chunks: split.map((chunk) => ({ id: chunk.id, parts: chunk.parts.length }))
      })
      const input: AnalysisInput = { analysisId: id, documentId, genre, chunks: split }
      try {
        analyses.setRunId(id, await engine.start(ANALYSIS_WORKFLOW, input))
      } catch (error) {
        analyses.fail(id, messageOf(error))
        throw error
      }
      return created
    },

    async get(id: string): Promise<Analysis> {
      const analysis = analyses.get(id)
      if (!analysis) throw new Problem('not_found', `No analysis ${id}.`)
      return reconcile(analysis)
    },

    async cancel(id: string): Promise<Analysis> {
      const analysis = analyses.get(id)
      if (!analysis) throw new Problem('not_found', `No analysis ${id}.`)
      if (analyses.cancel(id)) {
        // Parts already running finish their model call, but the canceled analysis ignores them.
        const runId = analyses.runId(id)
        if (runId) await engine.cancel(runId)
      }
      return analyses.get(id) as Analysis
    }
  }
}
