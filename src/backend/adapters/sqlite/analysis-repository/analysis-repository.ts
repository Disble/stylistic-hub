import type { DatabaseSync } from 'node:sqlite'
import type { Analysis, AnalysisProgress, ProfileStatus, Suggestion } from '../../../analysis/analysis'
import { ProgressTracker } from '../../../analysis/analysis-progress'
import type { WorkflowSuggestion } from '../../../analysis/schemas'
import type { AnalysisRepository, NewAnalysis, StoredSuggestion } from '../../../ports/analysis-repository'
import { suggestionId } from './analysis-repository.helpers'
import type { AnalysisRow, ChunkRow, SuggestionRow } from './analysis-repository.types'

/**
 * Analyses kept in the hub's SQLite database; every write checks the analysis is still running, except
 * the profile outcome, which a finished analysis still takes. Live progress is kept in memory only.
 */
export class SqliteAnalysisRepository implements AnalysisRepository {
  constructor(
    private readonly db: DatabaseSync,
    private readonly progress = new ProgressTracker()
  ) {}

  create({ id, documentId, chunks }: NewAnalysis): Analysis {
    this.transaction(() => {
      this.db
        .prepare(
          `INSERT INTO analysis (id, document_key, status, profile_status, created_at)
           VALUES (?, ?, 'running', 'pending', ?)`
        )
        .run(id, documentId, new Date().toISOString())
      const chunk = this.db.prepare(
        `INSERT INTO analysis_chunk (analysis_id, chunk_id, position, status, parts_total)
         VALUES (?, ?, ?, 'queued', ?)`
      )
      chunks.forEach((c, position) => chunk.run(id, c.id, position, c.parts))
    })
    return this.get(id) as Analysis
  }

  get(id: string): Analysis | undefined {
    const row = this.db.prepare('SELECT * FROM analysis WHERE id = ?').get(id) as AnalysisRow | undefined
    if (!row) return undefined
    const chunks = this.db
      .prepare(
        'SELECT chunk_id, status, dropped, error FROM analysis_chunk WHERE analysis_id = ? ORDER BY position'
      )
      .all(id) as unknown as ChunkRow[]
    const suggestions = this.db
      .prepare(
        'SELECT id, chunk_id, body FROM suggestion WHERE analysis_id = ? ORDER BY chunk_id, part, position'
      )
      .all(id) as unknown as SuggestionRow[]
    return {
      id: row.id,
      documentId: row.document_key,
      status: row.status,
      profile: row.profile_status,
      progress: row.status === 'running' ? this.progress.of(id) : null,
      createdAt: row.created_at,
      ...(row.finished_at ? { finishedAt: row.finished_at } : {}),
      chunks: chunks.map((c) => ({
        id: c.chunk_id,
        status: c.status,
        dropped: c.dropped,
        ...(c.error ? { error: c.error } : {}),
        suggestions: suggestions
          .filter((s) => s.chunk_id === c.chunk_id)
          .map((s) => ({ ...(JSON.parse(s.body) as WorkflowSuggestion), id: s.id }))
      }))
    }
  }

  runningIds(): string[] {
    const rows = this.db
      .prepare(`SELECT id FROM analysis WHERE status = 'running' ORDER BY created_at DESC, rowid DESC`)
      .all() as { id: string }[]
    return rows.map((row) => row.id)
  }

  setRunId(id: string, runId: string): void {
    this.db.prepare('UPDATE analysis SET run_id = ? WHERE id = ?').run(runId, id)
  }

  runId(id: string): string | undefined {
    const row = this.db.prepare('SELECT run_id FROM analysis WHERE id = ?').get(id) as
      { run_id: string | null } | undefined
    return row?.run_id ?? undefined
  }

  startChunk(id: string, chunkId: string): boolean {
    if (!this.running(id)) return false
    this.db
      .prepare(
        `UPDATE analysis_chunk SET status = 'running' WHERE analysis_id = ? AND chunk_id = ? AND status = 'queued'`
      )
      .run(id, chunkId)
    return true
  }

  /** A part already recorded is ignored, so a save that OpenWorkflow replays changes nothing. */
  completePart(
    id: string,
    chunkId: string,
    part: number,
    suggestions: WorkflowSuggestion[],
    dropped: number
  ): string[] {
    return this.transaction(() => {
      if (!this.running(id)) return []
      const { changes } = this.db
        .prepare('INSERT OR IGNORE INTO analysis_part (analysis_id, chunk_id, part) VALUES (?, ?, ?)')
        .run(id, chunkId, part)
      if (changes === 0) return []
      const ids = suggestions.map(() => suggestionId())
      const insert = this.db.prepare(
        'INSERT INTO suggestion (id, analysis_id, chunk_id, part, position, body) VALUES (?, ?, ?, ?, ?, ?)'
      )
      suggestions.forEach((s, position) =>
        insert.run(ids[position] as string, id, chunkId, part, position, JSON.stringify(s))
      )
      this.db
        .prepare(
          `UPDATE analysis_chunk SET
             parts_done = parts_done + 1,
             dropped = dropped + ?,
             status = CASE WHEN status = 'failed' THEN 'failed'
                           WHEN parts_done + 1 >= parts_total THEN 'completed'
                           ELSE 'running' END
           WHERE analysis_id = ? AND chunk_id = ?`
        )
        .run(dropped, id, chunkId)
      return ids
    })
  }

  setProgress(id: string, chunkId: string, part: number, progress: AnalysisProgress): void {
    // A part can still stream after a cancel or the finish; its progress would never be cleared.
    if (!this.running(id)) return
    this.progress.set(id, chunkId, part, progress)
  }

  clearProgress(id: string, chunkId: string, part: number): void {
    this.progress.clear(id, chunkId, part)
  }

  failChunk(id: string, chunkId: string, error: string): void {
    if (!this.running(id)) return
    this.db
      .prepare(
        `UPDATE analysis_chunk SET status = 'failed', error = ? WHERE analysis_id = ? AND chunk_id = ?`
      )
      .run(error, id, chunkId)
  }

  setProfile(id: string, status: ProfileStatus): void {
    this.db
      .prepare(`UPDATE analysis SET profile_status = ? WHERE id = ? AND status <> 'canceled'`)
      .run(status, id)
  }

  finish(id: string): Analysis {
    this.db
      .prepare(
        `UPDATE analysis SET
           finished_at = :now,
           status = CASE
             WHEN NOT EXISTS (SELECT 1 FROM analysis_chunk WHERE analysis_id = :id AND status <> 'completed') THEN 'completed'
             WHEN EXISTS (SELECT 1 FROM analysis_chunk WHERE analysis_id = :id AND status = 'completed') THEN 'partial'
             ELSE 'failed' END
         WHERE id = :id AND status = 'running'`
      )
      .run({ now: new Date().toISOString(), id })
    this.progress.clearAll(id)
    return this.get(id) as Analysis
  }

  cancel(id: string): boolean {
    return this.stop(id, 'canceled', null)
  }

  fail(id: string, error: string): void {
    this.stop(id, 'failed', error)
  }

  /** Ends a running analysis and its open chunks with `status`; false when it was not running. */
  private stop(id: string, status: 'canceled' | 'failed', error: string | null): boolean {
    let stopped = false
    this.transaction(() => {
      const { changes } = this.db
        .prepare(`UPDATE analysis SET status = ?, finished_at = ? WHERE id = ? AND status = 'running'`)
        .run(status, new Date().toISOString(), id)
      if (changes === 0) return
      this.db
        .prepare(
          `UPDATE analysis_chunk SET status = ?, error = ? WHERE analysis_id = ? AND status IN ('queued', 'running')`
        )
        .run(status, error, id)
      stopped = true
    })
    this.progress.clearAll(id)
    return stopped
  }

  suggestion(id: string): StoredSuggestion | undefined {
    const row = this.db
      .prepare(
        `SELECT s.body, s.analysis_id, s.chunk_id, a.document_key
         FROM suggestion s JOIN analysis a ON a.id = s.analysis_id WHERE s.id = ?`
      )
      .get(id) as { body: string; analysis_id: string; chunk_id: string; document_key: string } | undefined
    if (!row) return undefined
    const suggestion: Suggestion = { ...(JSON.parse(row.body) as WorkflowSuggestion), id }
    return { suggestion, documentId: row.document_key, analysisId: row.analysis_id, chunkId: row.chunk_id }
  }

  /** Whether the analysis still takes writes. */
  private running(id: string): boolean {
    const row = this.db.prepare('SELECT status FROM analysis WHERE id = ?').get(id) as
      { status: string } | undefined
    return row?.status === 'running'
  }

  /** Runs `write` in one transaction, so a reader never sees half of it, and returns what it returns. */
  private transaction<T>(write: () => T): T {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const result = write()
      this.db.exec('COMMIT')
      return result
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }
}
