import type {
  CanvasCard,
  Experiment,
  ExperimentTest,
  PartRef,
  TestResult,
  Usage
} from '../../../ports/experiment-repository'
import type { TestEdit } from '../../../experiments/replay'
import type { CanvasCardRow, ExperimentRow, ExperimentTestRow } from './experiment-repository.types'

/** The experiment a row holds; its problem is there only when the row names all four places of it. */
export function experimentOf(row: ExperimentRow): Experiment {
  const { suggestion_id: suggestionId, analysis_id: analysisId, chunk_id: chunkId, part } = row
  return {
    id: row.id,
    name: row.name,
    state: row.state,
    problem:
      suggestionId !== null && analysisId !== null && chunkId !== null && part !== null
        ? { suggestionId, analysisId, chunkId, part }
        : null,
    question: row.question,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

/** The test a row holds, its JSON columns parsed. */
export function testOf(row: ExperimentTestRow): ExperimentTest {
  return {
    id: row.id,
    experimentId: row.experiment_id,
    analysisId: row.analysis_id,
    parts: JSON.parse(row.parts) as PartRef[],
    ...(row.span_id !== null && { spanId: row.span_id }),
    edits: JSON.parse(row.edits) as TestEdit[],
    watchedSuggestionId: row.watched_suggestion_id,
    expects: row.expects,
    state: row.state,
    estimate: JSON.parse(row.estimate) as Usage,
    result: row.result === null ? null : (JSON.parse(row.result) as TestResult),
    error: row.error,
    createdAt: row.created_at,
    finishedAt: row.finished_at
  }
}

/** The card a row holds, its data parsed. */
export function cardOf(row: CanvasCardRow): CanvasCard {
  return {
    id: row.id,
    experimentId: row.experiment_id,
    kind: row.kind,
    x: row.x,
    y: row.y,
    w: row.w,
    h: row.h,
    data: JSON.parse(row.data) as Record<string, unknown>,
    choice: row.choice,
    comment: row.comment,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}
