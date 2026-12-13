import type { StatusRequest } from '../health-check'
import type { LanguageToolPaths } from '../languagetool'
import type { SupervisedChild } from '../supervisor'

/** Starts the server process; the child is supervised. */
export type SpawnServer = (command: string, args: string[], options: { cwd: string }) => SupervisedChild

/** What the host needs. */
export interface LanguageToolHostOptions {
  /** The installed paths, or undefined while the download is not ready (languagetool.paths). */
  paths: () => Promise<LanguageToolPaths | undefined>
  port: number
  /** The server's stdout and stderr are appended here. */
  logFile: string
  /** How long without a `want` before the server stops; ten minutes when omitted. */
  idleMs?: number | undefined
  spawn?: SpawnServer
  /** One request to the running server, for the "listening" log line; none when omitted. */
  request?: StatusRequest
  log?: (message: string) => void
}

/** The LanguageTool server as the main process runs it. */
export interface LanguageToolHost {
  /** Says an analysis needs the server: starts it when it is not running and restarts the idle countdown. */
  want(): Promise<void>
  /** Stops the server now and cancels what a pending `want` would start. */
  stop(): void
}
