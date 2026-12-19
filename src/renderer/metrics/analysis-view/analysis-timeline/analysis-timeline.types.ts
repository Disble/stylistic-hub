import type { TimelineRow } from '../analysis-view.types'

/** What the timeline needs from the view. */
export interface AnalysisTimelineProps {
  rows: TimelineRow[]
  /** The time the whole analysis took, which the scale and the bars are measured against. */
  totalMs: number
  /** Which step is selected: the key of its row. */
  selected: string
  /** The author picked the step with this key. */
  onSelect: (key: string) => void
}
