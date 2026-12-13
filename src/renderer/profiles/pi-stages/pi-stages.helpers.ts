import type { ProposalStageName } from '../../../shared/bridge'
import { DONE_LABELS, LIVE_LABELS } from './pi-stages.constants'

/** A length of time as a person says it: tenths under ten seconds, whole seconds, then minutes. */
export function formatDuration(ms: number): string {
  const seconds = ms / 1000
  if (seconds < 10) return `${(Math.floor(seconds * 10) / 10).toFixed(1)} s`
  if (seconds < 60) return `${Math.floor(seconds)} s`
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min ${Math.floor(seconds % 60)} s`
}

/** How the stage reads while Pi is in it. */
export function liveLabel(stage: ProposalStageName): string {
  return LIVE_LABELS[stage]
}

/** How the stage reads once Pi has moved on, with how long it took. */
export function doneLabel(stage: ProposalStageName, ms: number): string {
  return DONE_LABELS[stage](formatDuration(ms))
}
