import type { HistoryLine } from '../../../shared/bridge'
import { because } from '../reason-text'

/** What happened, in plain words, for each outcome the update engine records. */
export const HAPPENED: Record<HistoryLine['outcome'], (line: HistoryLine, version: string) => string> = {
  installed: ({ from, to }, version) =>
    from && to ? `Updated from ${from} to ${to}` : `Installed ${version}`,
  switched: ({ from, to, reason }) => `Switched from ${from ?? '?'} to ${to ?? '?'}${because(reason)}`,
  failed: ({ reason }, version) => `Could not install ${version}${because(reason)}`,
  marked_bad: ({ reason }, version) => `The hub will not install ${version} again${because(reason)}`,
  disabled: ({ reason }, version) =>
    reason === 'uninstalled' ? `Uninstalled ${version}` : `Turned off ${version}${because(reason)}`
}
