import type { ObservabilityAuthor, ObservabilityAuthorHeadline } from '../../../shared/bridge'

/** What the author charts need from the Metrics view. */
export interface AuthorChartsProps {
  author: ObservabilityAuthor
  /** What the period before is called, such as `30 days before`; undefined when the period has no bounds. */
  against: string | undefined
}

/** What the two headline figures of a period are, and what they were the period before. */
export interface HeadlineProps {
  headline: ObservabilityAuthorHeadline
  /** The period before's figures; null when the period has no bounds. */
  previous: ObservabilityAuthorHeadline | null
  against: string | undefined
}
