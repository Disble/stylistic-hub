import type { DuckDBValue } from '@duckdb/node-api'
import type { DecisionRecord, Span, SuggestionRecord } from '../../../ports/recorder'
import { createDuckDbFile } from '../file'
import {
  CREATE_SPAN_IMAGES_TABLE,
  INSERT_DECISION,
  INSERT_DECISION_PROPOSAL,
  INSERT_SPAN,
  INSERT_SPAN_IMAGES,
  INSERT_SUGGESTION
} from './recorder.constants'
import {
  decisionParameters,
  decisionProposalParameters,
  spanParameters,
  suggestionParameters
} from './recorder.helpers'
import type { DuckDbRecorder, DuckDbRecorderDeps } from './recorder.types'

/**
 * Keeps spans, suggestions and decisions in a DuckDB file. The file is opened, and its tables created when
 * missing, the first time there is a row to write; each row is written when it is given, with no queue. Once
 * opening or a write fails it logs one line and drops every later row, so a broken file never changes what
 * the backend does. The tables are created together with what the hub database already held, or not at all.
 */
export function createDuckDbRecorder({ path, log, history, file }: DuckDbRecorderDeps): DuckDbRecorder {
  const shared = file ?? createDuckDbFile({ path, ...(history && { history }) })
  let stopped = false

  const stop = (reason: unknown): void => {
    if (stopped) return
    stopped = true
    log(`observability: not recording (${String(reason)})`)
  }

  /** Creates the pictures side table on a file recorded before it, once, before the first span of this recorder. */
  let picturesReady: Promise<void> | undefined
  const preparePictures = (): Promise<void> =>
    (picturesReady ??= (async () => {
      if (stopped) return
      try {
        const { connection } = await shared.open()
        await connection.run(CREATE_SPAN_IMAGES_TABLE)
      } catch (error) {
        stop(error)
      }
    })())

  /** Writes one row per list of parameters, opening the file first when it is not open. */
  async function write(insert: string, rows: DuckDBValue[][]): Promise<void> {
    if (stopped || rows.length === 0) return
    try {
      const { connection } = await shared.open()
      for (const row of rows) await connection.run(insert, row)
    } catch (error) {
      stop(error)
    }
  }

  return {
    recordSpan: async (span: Span) => {
      await preparePictures()
      await write(INSERT_SPAN, [spanParameters(span)])
      if (typeof span.images === 'boolean') await write(INSERT_SPAN_IMAGES, [[span.id, span.images]])
    },

    recordSuggestions: (suggestions: SuggestionRecord[]) =>
      write(INSERT_SUGGESTION, suggestions.map(suggestionParameters)),

    recordDecision: async (decision: DecisionRecord) => {
      await write(INSERT_DECISION, [decisionParameters(decision)])
      const proposal = decisionProposalParameters(decision)
      if (proposal) await write(INSERT_DECISION_PROPOSAL, [proposal])
    },

    async close(): Promise<void> {
      stopped = true
      await shared.close()
    }
  }
}
