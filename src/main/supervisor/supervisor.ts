import type { SupervisedChild, SupervisorOptions, Supervisor } from './supervisor.types'

/**
 * Keeps one child process running, restarting it with backoff when it exits unexpectedly.
 * Custom code: no maintained package supervises Electron's utilityProcess (docs/architecture.md).
 */
export function createSupervisor({
  spawn,
  backoffMs,
  stableAfterMs = 60_000,
  onExit,
  crashLoop
}: SupervisorOptions): Supervisor {
  let child: SupervisedChild | undefined
  let restartTimer: ReturnType<typeof setTimeout> | undefined
  let attempt = 0
  /** Exits in a row of runs that never became stable. */
  let unstableExits = 0
  let stopped = false
  /** The child a requested restart or a halt killed, until it exited: nothing launches beside it. */
  let detached: SupervisedChild | undefined
  /** A child was asked for while `detached` was still exiting: it launches once that one is gone. */
  let wanted = false

  const launch = () => {
    restartTimer = undefined
    wanted = false
    const startedAt = Date.now()
    const current = spawn()
    child = current
    current.on('exit', (code) => {
      if (stopped || child !== current) return
      child = undefined
      if (Date.now() - startedAt >= stableAfterMs) {
        attempt = 0
        unstableExits = 0
      } else {
        unstableExits += 1
      }
      if (crashLoop && unstableExits >= crashLoop.exits && crashLoop.onCrashLoop()) {
        attempt = 0
        unstableExits = 0
        return
      }
      const restartInMs = backoffMs[Math.min(attempt, backoffMs.length - 1)] ?? 0
      attempt += 1
      onExit?.({ code, restartInMs })
      restartTimer = setTimeout(launch, restartInMs)
    })
  }

  /** Launches now, or once the detached child has exited: the new child must not race it for the port. */
  const launchWhenFree = () => {
    if (detached) wanted = true
    else launch()
  }

  /** Kills the running child; detached first, so its exit is not a crash. */
  const detach = () => {
    const previous = child
    if (!previous) return
    child = undefined
    detached = previous
    previous.on('exit', () => {
      detached = undefined
      if (wanted && !stopped) launch()
    })
    previous.kill()
  }

  return {
    start() {
      if (stopped || child || restartTimer) return
      launchWhenFree()
    },
    restart() {
      if (stopped) return
      if (restartTimer) clearTimeout(restartTimer)
      restartTimer = undefined
      attempt = 0
      unstableExits = 0
      detach()
      launchWhenFree()
    },
    stop() {
      stopped = true
      if (restartTimer) clearTimeout(restartTimer)
      restartTimer = undefined
      child?.kill()
      child = undefined
    },
    halt() {
      if (restartTimer) clearTimeout(restartTimer)
      restartTimer = undefined
      attempt = 0
      unstableExits = 0
      wanted = false
      const exiting = child ?? detached
      const exited = exiting
        ? new Promise<void>((resolve) => exiting.on('exit', () => resolve()))
        : Promise.resolve()
      detach()
      return exited
    }
  }
}
