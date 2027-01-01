import type { SpecialistSection } from '../../ports/research'
import type { InquirySource } from '../conversation/conversation.types'

/** The input of either specialist tool. */
export interface ResearchQuery {
  query: string
  /** The RAE section the read-entry tool opens; omitted means `dpd`. */
  section?: SpecialistSection | undefined
}

/** What the source tools know about one result before it is numbered. */
interface SourceCandidate {
  title: string
  url: string | undefined
  consultedAt?: string
  kind?: InquirySource['kind']
}

/** The numbered sources returned during one question, numbered in first-seen order. */
export interface SourceRegistry {
  /** The number of the distinct URL, or nothing when the URL is not http or https. */
  numberFor(candidate: SourceCandidate): number | undefined
  /** Every source numbered so far, in order. */
  all(): InquirySource[]
}
