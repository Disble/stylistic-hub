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
  /** Told when the process starts and when it exits unexpectedly. */
  status: ReturnType<typeof createServerStatus>
  /** Asked after 3 exits of runs that never became stable: true when it takes over (a rollback). */
  onCrashLoop: () => boolean
  /** Where LanguageTool listens; the backend reads it from `STYLISTIC_LANGUAGETOOL_URL`, which older servers ignore. */
  languageToolUrl?: string | undefined
  /** Each message the backend posts over its parent port (src/shared/backend-messages.ts). */
  onMessage?: (message: unknown) => void
}
