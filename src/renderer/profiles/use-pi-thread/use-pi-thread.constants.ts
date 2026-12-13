import type { PiThread } from './use-pi-thread.types'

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

/** The tag on the lines Pi changed. */
export const PI_TAG = 'Pi'

/** Why a proposal is dropped when the text moved on while Pi was reading. */
export const STALE_MESSAGE = 'The profile changed while Pi was reading it. Ask again.'

/** Opens the line of the request that says which part of the profile it is about. */
export const QUOTE_LEAD = 'About this part of the profile: '
