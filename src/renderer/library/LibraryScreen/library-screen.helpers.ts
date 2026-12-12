import type { Library } from '../../../shared/bridge'

/** When the last check ended and how, or that none has succeeded yet. */
export function checkText(library: Library): string | undefined {
  const { lastCheck } = library
  if (!lastCheck) return library.catalog ? undefined : 'No catalog check has succeeded since the hub opened.'
  const time = new Date(lastCheck.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return lastCheck.result === 'ok'
    ? `Last checked at ${time}.`
    : `The check at ${time} failed: ${lastCheck.result}.`
}
