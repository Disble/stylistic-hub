/** The part of a child process the supervisor relies on; Electron's UtilityProcess fits it. */
export interface SupervisedChild {
  on(event: 'exit', listener: (code: number) => void): void
  kill(): boolean
}

/** How to start the child and how long to wait between restarts. */
export interface SupervisorOptions {
  spawn: () => SupervisedChild
  /** Delays for consecutive crashes; the last one repeats. */
  backoffMs: readonly number[]
  /** A run this long counts as healthy and resets the backoff. Defaults to one minute. */
  stableAfterMs?: number
  /** Called on every unexpected exit, before the restart is scheduled. */
  onExit?: (event: { code: number; restartInMs: number }) => void
  /**
   * After `exits` exits of runs that never reached `stableAfterMs`, `onCrashLoop` is asked first: when it
   * returns true it takes over and no restart is scheduled; when false the backoff goes on.
   */
  crashLoop?: { exits: number; onCrashLoop: () => boolean }
}

/** Controls one supervised child process. */
export interface Supervisor {
  start(): void
  /** Replaces the child on request: the new one starts once the old one has exited, from the first delay. */
  restart(): void
  /** Stops for good: cancels a pending restart and kills the running child. */
  stop(): void
  /**
   * Stops until the next `start`: cancels a pending restart, kills the child and resolves once it exited, as well
   * as a child a requested restart detached, whose replacement is cancelled.
   */
  halt(): Promise<void>
}
