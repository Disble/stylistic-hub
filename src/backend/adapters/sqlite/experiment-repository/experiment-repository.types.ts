import type { CardKind, ExperimentState, TestState } from '../../../ports/experiment-repository'

/** A row of the `experiment` table. */
export interface ExperimentRow {
  id: string
  name: string
  state: ExperimentState
  suggestion_id: string | null
  analysis_id: string | null
  chunk_id: string | null
  part: number | null
  question: string | null
  created_at: string
  updated_at: string
}

/** A row of the `experiment_test` table; its lists and results are JSON text. */
export interface ExperimentTestRow {
  id: string
  experiment_id: string
  analysis_id: string
  parts: string
  span_id: string | null
  edits: string
  watched_suggestion_id: string | null
  expects: string | null
  state: TestState
  estimate: string
  result: string | null
  error: string | null
  created_at: string
  finished_at: string | null
}

/** A row of the `canvas_card` table; its data is JSON text. */
export interface CanvasCardRow {
  id: string
  experiment_id: string
  kind: CardKind
  x: number
  y: number
  w: number
  h: number
  data: string
  choice: string | null
  comment: string | null
  created_at: string
  updated_at: string
}
