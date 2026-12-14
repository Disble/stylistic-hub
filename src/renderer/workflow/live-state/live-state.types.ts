/** What a step says about a running analysis. */
export type LiveBadge = 'Done' | 'Working' | 'Next' | 'Later'

/** A running analysis as the canvas shows it. */
export interface LiveState {
  /** The document's title; null when it has none. */
  title: string | null
  /** The analysis step the analysis is in; undefined when no step matches. */
  workingId: string | undefined
  /** The badge of each step that has one, by step id. */
  badges: Record<string, LiveBadge>
}
