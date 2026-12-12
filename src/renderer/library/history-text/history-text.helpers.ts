import type { HistoryLine } from '../../../shared/bridge'
import { words } from '../reason-text'
import { HAPPENED } from './history-text.constants'

/** What happened, in plain words; an outcome a newer hub wrote, as words, instead of breaking the screen. */
function whatHappened(line: HistoryLine): string {
  const version = line.to ?? line.from ?? ''
  const happened = HAPPENED[line.outcome] as (typeof HAPPENED)[keyof typeof HAPPENED] | undefined
  if (happened) return happened(line, version)
  const outcome = words(String(line.outcome))
  return version ? `${version}: ${outcome}` : outcome
}

/** One history line: the date, then what happened. */
export function historyText(line: HistoryLine): string {
  return `${line.time.slice(0, 10)} · ${whatHappened(line)}`
}
