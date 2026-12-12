import { QUOTE_LEAD } from './use-pi-thread.constants'
import type { ProposalProgress } from '../../../shared/bridge'
import type { PiStageRecord, PiThread } from './use-pi-thread.types'

/** The request as Pi gets it: the message, under a first line that quotes the part of the profile it is about. */
export function requestText(message: string, quote: string | undefined): string {
  return quote ? `${QUOTE_LEAD}«${quote}»\n\n${message}` : message
}

/** An exchange as it stands in the history: a proposal a follow-up has since revised no longer waits for an answer. */
export function earlier(thread: PiThread): PiThread {
  return thread.status === 'proposal' ? { ...thread, status: 'replaced' } : thread
}

/** The stages with the one Pi is in ended at `now`. */
function closed(stages: PiStageRecord[], now: number): PiStageRecord[] {
  return stages.map((record, index) =>
    index === stages.length - 1 && record.endedAt === undefined ? { ...record, endedAt: now } : record
  )
}

/**
 * The thread after Pi reported `progress` at `now`: a new stage ends the one before it (a stage reported
 * again changes nothing), and thinking text is collected for the reader to open.
 */
export function withProgress(thread: PiThread, progress: ProposalProgress, now: number): PiThread {
  if (progress.type === 'thinking') return { ...thread, thinking: thread.thinking + progress.text }
  if (thread.stages.at(-1)?.stage === progress.stage) return thread
  return { ...thread, stages: [...closed(thread.stages, now), { stage: progress.stage, startedAt: now }] }
}

/** The thread with the stage Pi was in ended at `now`: Pi is no longer working. */
export function withStagesEnded(thread: PiThread, now: number): PiThread {
  return { ...thread, stages: closed(thread.stages, now) }
}
