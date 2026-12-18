import type { DuckDBValue } from '@duckdb/node-api'
import type { DecisionRecord, Span, SuggestionRecord } from '../../../ports/recorder'
import {
  CREATE_DECISION_TABLE,
  CREATE_SPAN_TABLE,
  CREATE_SUGGESTION_TABLE,
  HAS_TABLES,
  INSERT_DECISION,
  INSERT_SPAN,
  INSERT_SUGGESTION
} from './recorder.constants'
import { decisionParameters, spanParameters, suggestionParameters } from './recorder.helpers'
import type { DuckDbRecorder, DuckDbRecorderDeps, OpenFile } from './recorder.types'

/**
 * Keeps spans, suggestions and decisions in a DuckDB file. The file is opened, and its tables created when
 * missing, the first time there is a row to write; each row is written when it is given, with no queue. Once
 * opening or a write fails it logs one line and drops every later row, so a broken file never changes what
 * the backend does. The tables are created together with what the hub database already held, or not at all.
 */
export function createDuckDbRecorder({ path, log, history }: DuckDbRecorderDeps): DuckDbRecorder {
  let opening: Promise<OpenFile> | undefined
  let stopped = false

  const stop = (reason: unknown): void => {
    if (stopped) return
    stopped = true
    log(`observability: not recording (${String(reason)})`)
  }

  async function open(): Promise<OpenFile> {
    // Loaded here, not with the backend: a native addon that cannot load must only stop the recording.
    const { DuckDBInstance } = await import('@duckdb/node-api')
    const instance = await DuckDBInstance.create(path)
    const connection = await instance.connect()
    try {
      // One transaction: a history that cannot be read leaves no tables, so the next start loads it again.
      await connection.run('BEGIN TRANSACTION')
      const fresh = (await connection.runAndReadAll(HAS_TABLES)).getRows().length === 0
      for (const table of [CREATE_SPAN_TABLE, CREATE_SUGGESTION_TABLE, CREATE_DECISION_TABLE])
        await connection.run(table)
      const { suggestions, decisions } = (fresh && history?.()) || { suggestions: [], decisions: [] }
      for (const s of suggestions) await connection.run(INSERT_SUGGESTION, suggestionParameters(s))
      for (const d of decisions) await connection.run(INSERT_DECISION, decisionParameters(d))
      await connection.run('COMMIT')
      return { instance, connection }
    } catch (error) {
      // Both, or the file stays taken.
      connection.closeSync()
      instance.closeSync()
      throw error
    }
  }

  /** Writes one row per list of parameters, opening the file first when it is not open. */
  async function write(insert: string, rows: DuckDBValue[][]): Promise<void> {
    if (stopped || rows.length === 0) return
    try {
      opening ??= open()
      const { connection } = await opening
      for (const row of rows) await connection.run(insert, row)
    } catch (error) {
      stop(error)
    }
  }

  return {
    recordSpan: (span: Span) => write(INSERT_SPAN, [spanParameters(span)]),

    recordSuggestions: (suggestions: SuggestionRecord[]) =>
      write(INSERT_SUGGESTION, suggestions.map(suggestionParameters)),

    recordDecision: (decision: DecisionRecord) => write(INSERT_DECISION, [decisionParameters(decision)]),

    async close(): Promise<void> {
      stopped = true
      // A file that never opened has nothing to close.
      const file = await opening?.catch(() => undefined)
      file?.connection.closeSync()
      file?.instance.closeSync()
    }
  }
}
