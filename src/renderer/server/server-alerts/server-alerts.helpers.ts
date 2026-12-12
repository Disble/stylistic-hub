import type { ServerStatus } from '../../../shared/bridge'

/** Explains unexpected exits, so a crash loop is visible instead of the hub failing silently. */
export function crashMessage({ state, crashes, lastExitCode, restartInMs }: ServerStatus): string {
  const times = crashes === 1 ? '1 time' : `${crashes} times`
  const restart =
    state === 'restarting' && restartInMs !== undefined ? ` Restarting in ${restartInMs / 1000} s.` : ''
  return `The server stopped unexpectedly ${times} since the hub opened (last exit code ${lastExitCode}).${restart}`
}
