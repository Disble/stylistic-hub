import type { ObservabilityFilter } from '../../../shared/bridge'

/** Which view the screen shows: the metrics, or Explore on the filters of the row the author opened. */
export type ScreenView = { name: 'metrics' } | { name: 'explore'; filter: ObservabilityFilter }

/** An analysis the author asked to open, and the words its view's breadcrumb carries (when it started). */
export interface OpenedAnalysis {
  analysisId: string
  label: string
}
