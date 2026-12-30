import type { InquiryThread, InquiryTurn } from '../../inquiry/conversation/conversation.types'

/** Where the editorial conversations are kept: only turns that were answered. */
export interface InquiryRepository {
  /** The conversation with its turns in order, or nothing when none was stored under that id. */
  get(id: string): InquiryThread | undefined
  /**
   * Adds the turn after the ones `thread` holds; the first one stores the conversation and its context, which never
   * changes. False, with nothing written, when the stored conversation no longer has as many turns as `thread`.
   */
  append(thread: InquiryThread, turn: InquiryTurn): boolean
}
