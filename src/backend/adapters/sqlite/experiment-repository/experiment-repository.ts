import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import type {
  CanvasCard,
  CardChange,
  Experiment,
  ExperimentRepository,
  ExperimentTest,
  NewCard,
  NewExperiment,
  NewTest,
  TestResult
} from '../../../ports/experiment-repository'
import { cardOf, experimentOf, testOf } from './experiment-repository.helpers'
import type { CanvasCardRow, ExperimentRow, ExperimentTestRow } from './experiment-repository.types'

/** Experiments and their tests kept in the hub's SQLite database. */
export class SqliteExperimentRepository implements ExperimentRepository {
  constructor(private readonly db: DatabaseSync) {}

  /** The first row a query answers, or nothing. */
  private row<R>(sql: string, ...params: string[]): R | undefined {
    return this.db.prepare(sql).get(...params) as unknown as R | undefined
  }

  /** Every row a query answers. */
  private rows<R>(sql: string, ...params: string[]): R[] {
    return this.db.prepare(sql).all(...params) as unknown as R[]
  }

  create({ id, name, problem, question }: NewExperiment): Experiment {
    const now = new Date().toISOString()
    this.db
      .prepare(
        `INSERT INTO experiment (id, name, state, suggestion_id, analysis_id, chunk_id, part, question, created_at,
           updated_at)
         VALUES (?, ?, 'open', ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        name,
        problem?.suggestionId ?? null,
        problem?.analysisId ?? null,
        problem?.chunkId ?? null,
        problem?.part ?? null,
        question ?? null,
        now,
        now
      )
    return this.get(id) as Experiment
  }

  list(): Experiment[] {
    return this.rows<ExperimentRow>('SELECT * FROM experiment ORDER BY updated_at DESC, rowid DESC').map(
      experimentOf
    )
  }

  get(id: string): Experiment | undefined {
    const row = this.row<ExperimentRow>('SELECT * FROM experiment WHERE id = ?', id)
    return row && experimentOf(row)
  }

  setQuestion(id: string, question: string): boolean {
    return (
      this.run(
        'UPDATE experiment SET question = ?, updated_at = ? WHERE id = ?',
        question,
        new Date().toISOString(),
        id
      ) > 0
    )
  }

  close(id: string): boolean {
    return (
      this.run(
        `UPDATE experiment SET state = 'closed', updated_at = ? WHERE id = ? AND state = 'open'`,
        new Date().toISOString(),
        id
      ) > 0
    )
  }

  addTest(test: NewTest): ExperimentTest {
    const now = new Date().toISOString()
    this.touching(
      test.experimentId,
      now,
      `INSERT INTO experiment_test (id, experiment_id, analysis_id, parts, span_id, edits, watched_suggestion_id,
         expects, state, estimate, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'planned', ?, ?)`,
      [
        test.id,
        test.experimentId,
        test.analysisId,
        JSON.stringify(test.parts),
        test.spanId ?? null,
        JSON.stringify(test.edits),
        test.watchedSuggestionId,
        test.expects ?? null,
        JSON.stringify(test.estimate),
        now
      ]
    )
    return this.test(test.id) as ExperimentTest
  }

  test(id: string): ExperimentTest | undefined {
    const row = this.row<ExperimentTestRow>('SELECT * FROM experiment_test WHERE id = ?', id)
    return row && testOf(row)
  }

  tests(experimentId: string): ExperimentTest[] {
    return this.rows<ExperimentTestRow>(
      'SELECT * FROM experiment_test WHERE experiment_id = ? ORDER BY created_at, rowid',
      experimentId
    ).map(testOf)
  }

  start(id: string): boolean {
    return this.run(`UPDATE experiment_test SET state = 'running' WHERE id = ? AND state = 'planned'`, id) > 0
  }

  finish(id: string, result: TestResult): void {
    this.run(
      `UPDATE experiment_test SET state = 'done', result = ?, finished_at = ? WHERE id = ? AND state = 'running'`,
      JSON.stringify(result),
      new Date().toISOString(),
      id
    )
  }

  fail(id: string, error: string): void {
    this.run(
      `UPDATE experiment_test SET state = 'failed', error = ?, finished_at = ? WHERE id = ? AND state = 'running'`,
      error,
      new Date().toISOString(),
      id
    )
  }

  cards(experimentId: string): CanvasCard[] {
    return this.rows<CanvasCardRow>(
      'SELECT * FROM canvas_card WHERE experiment_id = ? ORDER BY created_at, rowid',
      experimentId
    ).map(cardOf)
  }

  card(id: string): CanvasCard | undefined {
    const row = this.row<CanvasCardRow>('SELECT * FROM canvas_card WHERE id = ?', id)
    return row && cardOf(row)
  }

  addCard({ id, experimentId, kind, x, y, w, h, data }: NewCard): CanvasCard {
    const now = new Date().toISOString()
    this.touching(
      experimentId,
      now,
      `INSERT INTO canvas_card (id, experiment_id, kind, x, y, w, h, data, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, experimentId, kind, x, y, w, h, JSON.stringify(data), now, now]
    )
    return this.card(id) as CanvasCard
  }

  changeCard(id: string, { x, y, w, h, data }: CardChange): CanvasCard | undefined {
    const card = this.card(id)
    if (!card) return undefined
    const now = new Date().toISOString()
    this.touching(
      card.experimentId,
      now,
      `UPDATE canvas_card SET x = ?, y = ?, w = ?, h = ?, data = ?, choice = ?, updated_at = ? WHERE id = ?`,
      [
        x ?? card.x,
        y ?? card.y,
        w ?? card.w,
        h ?? card.h,
        JSON.stringify(data ?? card.data),
        data === undefined ? card.choice : null,
        now,
        id
      ]
    )
    return this.card(id)
  }

  removeCard(id: string): boolean {
    const card = this.card(id)
    if (!card) return false
    this.touching(card.experimentId, new Date().toISOString(), 'DELETE FROM canvas_card WHERE id = ?', [id])
    return true
  }

  choose(id: string, choice: string): void {
    this.setCardColumn(id, 'choice', choice)
  }

  comment(id: string, comment: string): void {
    this.setCardColumn(id, 'comment', comment)
  }

  /** Sets one text column of a card and marks its experiment changed. */
  private setCardColumn(id: string, column: 'choice' | 'comment', value: string): void {
    const card = this.card(id)
    if (!card) return
    this.touching(
      card.experimentId,
      new Date().toISOString(),
      `UPDATE canvas_card SET ${column} = ? WHERE id = ?`,
      [value, id]
    )
  }

  /** Runs one write and says how many rows it changed. */
  private run(sql: string, ...params: SQLInputValue[]): number {
    return Number(this.db.prepare(sql).run(...params).changes)
  }

  /** Runs a write on one experiment's tests or canvas and marks the experiment changed, together or not at all. */
  private touching(experimentId: string, now: string, sql: string, params: SQLInputValue[]): void {
    this.db.exec('BEGIN')
    try {
      this.run(sql, ...params)
      this.run('UPDATE experiment SET updated_at = ? WHERE id = ?', now, experimentId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }
}
