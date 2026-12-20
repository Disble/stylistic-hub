import type { DatabaseSync } from 'node:sqlite'
import type {
  Experiment,
  ExperimentRepository,
  ExperimentTest,
  NewExperiment,
  NewTest,
  TestResult
} from '../../../ports/experiment-repository'
import { experimentOf, testOf } from './experiment-repository.helpers'
import type { ExperimentRow, ExperimentTestRow } from './experiment-repository.types'

/** Experiments and their tests kept in the hub's SQLite database. */
export class SqliteExperimentRepository implements ExperimentRepository {
  constructor(private readonly db: DatabaseSync) {}

  create({ id, name, problem }: NewExperiment): Experiment {
    const now = new Date().toISOString()
    this.db
      .prepare(
        `INSERT INTO experiment (id, name, state, suggestion_id, analysis_id, chunk_id, part, created_at, updated_at)
         VALUES (?, ?, 'open', ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        name,
        problem?.suggestionId ?? null,
        problem?.analysisId ?? null,
        problem?.chunkId ?? null,
        problem?.part ?? null,
        now,
        now
      )
    return this.get(id) as Experiment
  }

  list(): Experiment[] {
    const rows = this.db
      .prepare('SELECT * FROM experiment ORDER BY updated_at DESC, rowid DESC')
      .all() as unknown as ExperimentRow[]
    return rows.map(experimentOf)
  }

  get(id: string): Experiment | undefined {
    const row = this.db.prepare('SELECT * FROM experiment WHERE id = ?').get(id) as unknown as
      ExperimentRow | undefined
    return row && experimentOf(row)
  }

  addTest({
    id,
    experimentId,
    analysisId,
    parts,
    edits,
    watchedSuggestionId,
    estimate
  }: NewTest): ExperimentTest {
    const now = new Date().toISOString()
    this.db.exec('BEGIN')
    try {
      this.db
        .prepare(
          `INSERT INTO experiment_test (id, experiment_id, analysis_id, parts, edits, watched_suggestion_id,
             state, estimate, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 'planned', ?, ?)`
        )
        .run(
          id,
          experimentId,
          analysisId,
          JSON.stringify(parts),
          JSON.stringify(edits),
          watchedSuggestionId,
          JSON.stringify(estimate),
          now
        )
      this.db.prepare('UPDATE experiment SET updated_at = ? WHERE id = ?').run(now, experimentId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return this.test(id) as ExperimentTest
  }

  test(id: string): ExperimentTest | undefined {
    const row = this.db.prepare('SELECT * FROM experiment_test WHERE id = ?').get(id) as unknown as
      ExperimentTestRow | undefined
    return row && testOf(row)
  }

  tests(experimentId: string): ExperimentTest[] {
    const rows = this.db
      .prepare('SELECT * FROM experiment_test WHERE experiment_id = ? ORDER BY created_at, rowid')
      .all(experimentId) as unknown as ExperimentTestRow[]
    return rows.map(testOf)
  }

  start(id: string): boolean {
    const { changes } = this.db
      .prepare(`UPDATE experiment_test SET state = 'running' WHERE id = ? AND state = 'planned'`)
      .run(id)
    return changes > 0
  }

  finish(id: string, result: TestResult): void {
    this.db
      .prepare(
        `UPDATE experiment_test SET state = 'done', result = ?, finished_at = ? WHERE id = ? AND state = 'running'`
      )
      .run(JSON.stringify(result), new Date().toISOString(), id)
  }

  fail(id: string, error: string): void {
    this.db
      .prepare(
        `UPDATE experiment_test SET state = 'failed', error = ?, finished_at = ? WHERE id = ? AND state = 'running'`
      )
      .run(error, new Date().toISOString(), id)
  }
}
