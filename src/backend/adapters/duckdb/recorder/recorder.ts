import type { Span } from '../../../ports/recorder'
import { CREATE_SPAN_TABLE, INSERT_SPAN } from './recorder.constants'
import { spanParameters } from './recorder.helpers'
import type { DuckDbRecorder, DuckDbRecorderDeps, OpenFile } from './recorder.types'

/**
 * Keeps spans in a DuckDB file. The file is opened, and the table created when missing, the first time a span
 * arrives; each span is written when it is given, with no queue. Once opening or a write fails it logs one line
 * and drops every later span, so a broken file never changes what the backend does.
 */
export function createDuckDbRecorder({ path, log }: DuckDbRecorderDeps): DuckDbRecorder {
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
    try {
      const connection = await instance.connect()
      await connection.run(CREATE_SPAN_TABLE)
      return { instance, connection }
    } catch (error) {
      instance.closeSync()
      throw error
    }
  }

  return {
    async recordSpan(span: Span): Promise<void> {
      if (stopped) return
      try {
        opening ??= open()
        const { connection } = await opening
        await connection.run(INSERT_SPAN, spanParameters(span))
      } catch (error) {
        stop(error)
      }
    },

    async close(): Promise<void> {
      stopped = true
      // A file that never opened has nothing to close.
      const file = await opening?.catch(() => undefined)
      file?.connection.closeSync()
      file?.instance.closeSync()
    }
  }
}
