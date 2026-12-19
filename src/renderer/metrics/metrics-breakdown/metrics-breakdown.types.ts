import type { PeriodRange } from '../period'
import type { BreakdownRows, Dimension } from '../use-metrics'

/** The columns a breakdown can be sorted by. */
export type SortKey = 'calls' | 'tokens' | 'cost' | 'suggestions' | 'accepted'

/** One figure of a row as it is written, and how it moved against the period before (empty when it is not compared). */
export interface Figure {
  value: string
  change: string
}

/** One row of the breakdown, ready to draw. */
export interface BreakdownLine {
  /** The value of the dimension; null for the rows that have none. */
  key: string | null
  name: string
  /** What is written under the name: why a step has no figures, or since when a prompt version has been used. */
  note: string
  calls: Figure
  tokens: Figure
  cost: Figure
  suggestions: Figure
  accepted: Figure
  /** What each column sorts by; a row with nothing in that column sorts last. */
  sort: Record<SortKey, number>
}

/** What the breakdown needs from the screen. */
export interface MetricsBreakdownProps {
  /** The rows of the dimension that was last read; undefined before the first read. */
  breakdown: BreakdownRows | undefined
  /** The dimension tab to show as selected. */
  dimension: Dimension
  /** Suggestions of the period that the author has not decided yet. */
  pending: number
  /** The period shown: a prompt version is noted "since" only when it first appeared inside it. */
  range: PeriodRange
  /** What the change under each figure is against, such as `30 days before`; undefined when the period has no bounds. */
  against: string | undefined
  onSelect: (dimension: Dimension) => void
  /** The author opened a row to see the cases behind it. */
  onOpen: (dimension: Dimension, key: string | null) => void
}
