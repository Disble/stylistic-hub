import type { Finding } from '../finding/index.js'

/** 1-based line and column of a UTF-16 offset. The column counts UTF-16 code units, like editors' LSP. */
export interface LineColumn {
  line: number
  column: number
}

/** The output formats of `stylistic-lint check`. */
export type OutputFormat = 'json' | 'ndjson' | 'text'

/** A finding as the CLI prints it: the library's finding plus its line and column. */
export type CliFinding = Finding & LineColumn

/** The CLI's input and output, injected so tests run it without a process. */
export interface CliIO {
  /** Reads all of standard input. */
  readStdin(): string
  /** Reads a file as UTF-8. */
  readFile(path: string): string
  stdout(text: string): void
  stderr(text: string): void
}

/** The parsed options of `stylistic-lint check` that shape the run (see `CLI_OPTIONS`). */
export interface CliValues {
  format?: string | undefined
  only?: string | undefined
  'user-words'?: string | undefined
  'never-mark'?: string | undefined
  names?: string | undefined
  'echo-window'?: string | undefined
}
