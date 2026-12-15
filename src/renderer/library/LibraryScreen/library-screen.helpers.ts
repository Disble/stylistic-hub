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

/**
 * True when the last check worked and left nothing newer to install. A module that is offered but not
 * installed is the user's choice, not a pending update.
 */
export function isUpToDate({ checking, lastCheck, firstRun, components }: Library): boolean {
  if (checking || firstRun || lastCheck?.result !== 'ok') return false
  return components.every(
    ({ installed, available, requested }) =>
      !requested && (!installed || !available || available === installed)
  )
}
