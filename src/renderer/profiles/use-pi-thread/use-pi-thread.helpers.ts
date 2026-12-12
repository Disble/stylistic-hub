import { QUOTE_LEAD } from './use-pi-thread.constants'
import type { PiThread } from './use-pi-thread.types'

/** The request as Pi gets it: the message, under a first line that quotes the part of the profile it is about. */
export function requestText(message: string, quote: string | undefined): string {
  return quote ? `${QUOTE_LEAD}«${quote}»\n\n${message}` : message
}

/** An exchange as it stands in the history: a proposal a follow-up has since revised no longer waits for an answer. */
export function earlier(thread: PiThread): PiThread {
  return thread.status === 'proposal' ? { ...thread, status: 'replaced' } : thread
}
