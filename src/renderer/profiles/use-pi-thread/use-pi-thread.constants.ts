import type { PiSession, PiStatus, PiThread } from './use-pi-thread.types'

/** A conversation that has not started. */
export const NEW_THREAD: PiThread = {
  id: 0,
  status: 'idle',
  request: '',
  summary: '',
  error: '',
  changes: 0,
  stages: [],
  thinking: '',
  images: []
}

/** The bridge lives for the renderer window, not for the lifetime of the Profiles tab. */
export const CHATS = new WeakMap<typeof window.hub, Map<string, PiSession>>()

/** The tag on the lines Pi changed. */
export const PI_TAG = 'Pi'

/** Why a proposal is dropped when the text moved on while Pi was reading. */
export const STALE_MESSAGE = 'The profile changed while Pi was reading it. Ask again.'

/** Opens the line of the request that says which part of the profile it is about. */
export const QUOTE_LEAD = 'About this part of the profile: '

/** The longest request the server takes, in characters: `PROPOSAL_REQUEST_MAX_LENGTH` of its API. */
export const REQUEST_MAX_LENGTH = 4000

/** The most of an earlier quote Pi is told again: a quote can be the whole profile. */
export const EARLIER_QUOTE_MAX_LENGTH = 300

/** The least room for each text of a shortened earlier exchange; with less, it says nothing useful. */
export const EARLIER_TEXT_MIN_LENGTH = 40

/** Opens the earlier messages in a request. */
export const EARLIER_LEAD =
  'Earlier messages of this conversation, oldest first. They are context only: do not carry them out again. ' +
  'The open profile is the text as it stands now, with any proposal still open already in it; ' +
  'where these messages differ from it, the profile is right.'

/** Opens the user's new message, under the earlier ones. */
export const CURRENT_LEAD = 'The current request, the only one to carry out:'

/** What Pi is told became of each earlier answer; an exchange in any other state had no answer to tell. */
export const EARLIER_OUTCOMES: Partial<Record<PiStatus, string>> = {
  kept: 'the user kept this change',
  undone: 'the user undid this change; it is not in the profile',
  expired: 'the profile changed; this proposal was not applied',
  replaced: 'proposed a change, followed up below',
  unchanged: 'changed nothing'
}
