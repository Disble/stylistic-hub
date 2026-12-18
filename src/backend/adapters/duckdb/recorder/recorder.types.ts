import type { Recorder, RecorderHistory } from '../../../ports/recorder'
import type { DuckDbFile } from '../file'

/** What the DuckDB recorder needs from its surroundings. */
export interface DuckDbRecorderDeps {
  /** The DuckDB file. It and its folder's file are only touched when the first span is recorded. */
  path: string
  /** Receives the one line logged when the file cannot be opened or written. */
  log(message: string): void
  /** What the hub database already holds, read once, when the file's tables are first created. */
  history?(): RecorderHistory
  /** The file a reader shares with this recorder; one made from `path` and `history` when left out. */
  file?: DuckDbFile
}

/** The recorder over the DuckDB file, with the way to close the file. */
export interface DuckDbRecorder extends Recorder {
  /** Closes the file if it was opened; later spans are dropped without a log. Never rejects. */
  close(): Promise<void>
}
