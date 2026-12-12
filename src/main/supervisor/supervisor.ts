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
  /** The child a requested restart killed, until it exited. */
  let detached: SupervisedChild | undefined
  /** Bumped by `halt`, so a restart requested before it launches nothing. */
  let epoch = 0

  const launch = () => {
    restartTimer = undefined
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

  return {
    start() {
      if (stopped || child || restartTimer) return
      launch()
    },
    restart() {
      if (stopped) return
      if (restartTimer) clearTimeout(restartTimer)
      restartTimer = undefined
      attempt = 0
      unstableExits = 0
      const previous = child
      if (!previous) {
        launch()
        return
      }
      // Detached first, so its exit is not a crash; the new child must not race it for the port.
      child = undefined
      detached = previous
      const requestedIn = epoch
      previous.on('exit', () => {
        if (detached === previous) detached = undefined
        if (!stopped && !child && !restartTimer && requestedIn === epoch) launch()
      })
      previous.kill()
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
      epoch += 1
      const previous = child
      child = undefined
      const exited = (target: SupervisedChild | undefined) =>
        target ? new Promise<void>((resolve) => target.on('exit', () => resolve())) : undefined
      const waits = [exited(previous), exited(detached)]
      previous?.kill()
      return Promise.all(waits).then(() => undefined)
    }
  }
}
