import type { BreakdownFigures } from '../../../ports/observability-reader'
import type { DuckDbFile } from '../file'

/** What the DuckDB reader needs from its surroundings. */
export interface DuckDbReaderDeps {
  /** The DuckDB file's path: a read finds out through it whether the file exists, and never creates it. */
  path: string
  /** The file the recorder writes; one instance holds it, so the reader never opens a second one. */
  file: DuckDbFile
}

/** What a query is given by name: every `$name` of its text must have a value, and none may be left over. */
export type QueryValues = Record<string, string | number | null>

/** A row of a breakdown query: the value of the dimension, and the figures of the period. */
export type BreakdownRecord = BreakdownFigures & { dimension: string | null }
