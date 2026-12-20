/** An analysis the author opened from the list: what the screens after it call it. */
export interface OpenedAnalysis {
  analysisId: string
  /** The document's name. */
  title: string
  /** When it started, to the minute: `Dec 17, 19:05`. */
  moment: string
  /** The day it started: `Dec 17`. */
  day: string
}
