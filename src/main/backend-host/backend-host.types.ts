import type { createServerStatus } from '../server-status'

/** What the backend process needs to start. */
export interface BackendOptions {
  certificatesDir: string
  database: string
  /** Pi's directory, shared with the main process's sign-in. */
  piDir: string
  port: number
  /** The built add-in, served when present. */
  addinDir?: string | undefined
  token: string
  /** Where the server's output is appended, so the Server screen's logs folder holds it. */
  logFile: string
  /** Resolves true once the backend accepts connections on `port`, false if `signal` aborts first; the real one polls. */
  listening?: ((port: number, signal: AbortSignal) => Promise<boolean>) | undefined
  /** Told when the backend answers and when the process exits unexpectedly. */
  status: ReturnType<typeof createServerStatus>
  /** Asked after 3 exits of runs that never became stable: true when it takes over (a rollback). */
  onCrashLoop: () => boolean
  /** Where LanguageTool listens; the backend reads it from `STYLISTIC_LANGUAGETOOL_URL`, which older servers ignore. */
  languageToolUrl?: string | undefined
  /** The dlexa executable; the backend reads it from `STYLISTIC_DLEXA_PATH`, which older servers ignore. */
  dlexaPath?: string | undefined
  /** The user's Exa key file; the backend reads it from `STYLISTIC_EXA_KEY_FILE`, always set. */
  exaKeyFile: string
  /** Each message the backend posts over its parent port (src/shared/backend-messages.ts). */
  onMessage?: (message: unknown) => void
}
