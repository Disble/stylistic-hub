import {
  CREATE_DECISION_PROPOSAL_TABLE,
  CREATE_DECISION_TABLE,
  CREATE_SPAN_TABLE,
  CREATE_SUGGESTION_TABLE,
  HAS_TABLES,
  INSERT_DECISION,
  INSERT_DECISION_PROPOSAL,
  INSERT_SUGGESTION
} from '../recorder/recorder.constants'
import {
  decisionParameters,
  decisionProposalParameters,
  suggestionParameters
} from '../recorder/recorder.helpers'
import type { DuckDbFile, DuckDbFileDeps, OpenFile } from './file.types'

/**
 * The backend's one DuckDB file, opened the first time someone needs it. The recorder and the reader take
 * the same one, since the file can only be held by one instance. The tables are created together with what
 * the hub database already held, or not at all.
 */
export function createDuckDbFile({ path, history }: DuckDbFileDeps): DuckDbFile {
  let opening: Promise<OpenFile> | undefined

  async function openFile(): Promise<OpenFile> {
    // Loaded here, not with the backend: a native addon that cannot load must only stop the recording.
    const { DuckDBInstance } = await import('@duckdb/node-api')
    const instance = await DuckDBInstance.create(path)
    const connection = await instance.connect()
    try {
      // One transaction: a history that cannot be read leaves no tables, so the next start loads it again.
      await connection.run('BEGIN TRANSACTION')
      const fresh = (await connection.runAndReadAll(HAS_TABLES)).getRows().length === 0
      for (const table of [
        CREATE_SPAN_TABLE,
        CREATE_SUGGESTION_TABLE,
        CREATE_DECISION_TABLE,
        CREATE_DECISION_PROPOSAL_TABLE
      ])
        await connection.run(table)
      // The previous three-column side table gains the nullable flag before any write or read uses it.
      await connection.run('ALTER TABLE decision_proposal ADD COLUMN IF NOT EXISTS consulted BOOLEAN')
      const legacyColumns = (
        await connection.runAndReadAll(
          `SELECT 1 FROM information_schema.columns
           WHERE table_name = 'decision' AND column_name IN ('proposal_text', 'proposal_origin')`
        )
      ).getRows().length
      if (legacyColumns === 2)
        await connection.run(
          `INSERT OR IGNORE INTO decision_proposal (decision_id, text, origin, consulted)
           SELECT id, proposal_text, proposal_origin, NULL FROM decision WHERE proposal_text IS NOT NULL`
        )
      const { suggestions, decisions } = (fresh && history?.()) || { suggestions: [], decisions: [] }
      for (const s of suggestions) await connection.run(INSERT_SUGGESTION, suggestionParameters(s))
      for (const d of decisions) {
        await connection.run(INSERT_DECISION, decisionParameters(d))
        const proposal = decisionProposalParameters(d)
        if (proposal) await connection.run(INSERT_DECISION_PROPOSAL, proposal)
      }
      await connection.run('COMMIT')
      return { instance, connection }
    } catch (error) {
      // Both, or the file stays taken.
      connection.closeSync()
      instance.closeSync()
      throw error
    }
  }

  return {
    open: () => (opening ??= openFile()),

    async close(): Promise<void> {
      // A file that never opened has nothing to close.
      const file = await opening?.catch(() => undefined)
      file?.connection.closeSync()
      file?.instance.closeSync()
    }
  }
}
