import type { SupervisedChild } from '../supervisor'

/** Starts the loader process; Node's `child_process.spawn` fits it. */
export type SpawnLoader = (command: string, args: string[]) => SupervisedChild

/** What the Word session loader runs. */
export interface WordSessionOptions {
  /** `word-session.ps1`, which watches Word and loads Stylistic into each new session. */
  script: string
  /**
   * The document that refers to the sideloaded add-in, or a function that names it each time the loader starts:
   * the trigger written for the registered module version, else the bundled one (app.ts, word-trigger.ts).
   */
  document: string | (() => string)
  /** The hub's process id; the script exits when the hub is gone. */
  parentPid: number
  /** Where the script keeps a log of what it did; the packaged hub has no console to read. */
  logFile?: string
  spawn?: SpawnLoader
}
