import {
  CHATS,
  NEW_THREAD,
  CURRENT_LEAD,
  EARLIER_LEAD,
  EARLIER_OUTCOMES,
  EARLIER_QUOTE_MAX_LENGTH,
  EARLIER_TEXT_MIN_LENGTH,
  QUOTE_LEAD,
  REQUEST_MAX_LENGTH
} from './use-pi-thread.constants'
import type { ProposalProgress } from '../../../shared/bridge'
import type { Conversation, PiSession, PiStageRecord, PiThread } from './use-pi-thread.types'

/** React subscribes only while the profile is mounted. Its pending turn can finish while it is away. */
export function sessionFor(id: string): PiSession {
  const chats = CHATS.get(window.hub) ?? new Map<string, PiSession>()
  const existing = chats.get(id)
  if (existing) return existing
  CHATS.set(window.hub, chats)
  let state: Conversation = { thread: NEW_THREAD, history: [] }
  const listeners = new Set<() => void>()
  const session: PiSession = {
    read: () => state,
    update: (changes) => {
      state = { ...state, ...changes }
      for (const notify of listeners) notify()
    },
    subscribe: (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    }
  }
  chats.set(id, session)
  return session
}

/** The request as Pi gets it: the message, under a first line that quotes the part of the profile it is about. */
export function requestText(message: string, quote: string | undefined): string {
  return quote ? `${QUOTE_LEAD}«${quote}»\n\n${message}` : message
}

/** `text` in at most `max` characters, never ending in half an emoji. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text
  return `${text.slice(0, Math.max(0, max - 1)).replace(/[\uD800-\uDBFF]$/, '')}…`
}

/** An earlier exchange in words, each of its texts in at most `max` characters. */
function told({ request, quote, status, summary }: PiThread, max: number): string {
  const about = quote ? `, about «${clip(quote, Math.min(max, EARLIER_QUOTE_MAX_LENGTH))}»` : ''
  const answer = summary ? `: ${clip(summary, max)}` : ''
  return `User${about}: ${clip(request, max)}\nPi (${EARLIER_OUTCOMES[status]})${answer}\n\n`
}

/**
 * The request under the answered exchanges before it, so Pi can follow the conversation. The request always
 * goes whole; the newest exchanges take the room the server leaves, and the oldest of them is shortened to fit.
 */
export function withEarlier(request: string, past: PiThread[]): string {
  const lead = `${EARLIER_LEAD}\n\n`
  const current = `${CURRENT_LEAD}\n${request}`
  let room = REQUEST_MAX_LENGTH - lead.length - current.length
  let earlierText = ''
  for (const thread of past.filter(({ status }) => EARLIER_OUTCOMES[status]).reverse()) {
    let text = told(thread, REQUEST_MAX_LENGTH)
    const fits = text.length <= room
    if (!fits) {
      // An exchange has three texts at most: the quote, the message and the answer.
      const share = Math.floor((room - told(thread, 0).length) / 3)
      if (share < EARLIER_TEXT_MIN_LENGTH) break
      text = told(thread, share)
    }
    earlierText = text + earlierText
    room -= text.length
    if (!fits) break
  }
  return earlierText ? `${lead}${earlierText}${current}` : request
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
