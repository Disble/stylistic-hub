import type { DuckDBConnection, DuckDBInstance } from '@duckdb/node-api'
import type { RecorderHistory } from '../../../ports/recorder'

/** What the open file needs from its surroundings. */
export interface DuckDbFileDeps {
  /** The DuckDB file. Nothing touches it until `open()` is called. */
  path: string
  /** What the hub database already holds, read once, when the file's tables are first created. */
  history?(): RecorderHistory
}

/** An open file: the instance and the one connection that reads and writes it. */
export interface OpenFile {
  instance: DuckDBInstance
  connection: DuckDBConnection
}

/** The one DuckDB file of the backend, shared by whoever records into it and whoever reads it. */
export interface DuckDbFile {
  /**
   * Opens the file, creating its tables when missing, the first time it is called; every call gets the same
   * open file. DuckDB lets one instance hold the file, so a second one would fail. Rejects, now and for
   * every later call, when opening failed.
   */
  open(): Promise<OpenFile>
  /** Closes the file if it was opened. Never rejects. */
  close(): Promise<void>
}
