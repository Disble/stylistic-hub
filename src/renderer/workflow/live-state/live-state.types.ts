/** What a step says about a running analysis. */
export type LiveBadge = 'Done' | 'Working' | 'Next' | 'Later'

/** Where an analysis is: the section being read, of how many. */
export interface LiveSection {
  k: number
  n: number
}

/** A running analysis as the canvas shows it. */
export interface LiveState {
  /** The document's title; null when it has none. */
  title: string | null
  section: LiveSection
  /** The analysis step the analysis is in; undefined when no step matches. */
  workingId: string | undefined
  /** The badge of each step that has one, by step id. */
  badges: Record<string, LiveBadge>
}
