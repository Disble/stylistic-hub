import type { ObservabilityFilter } from '../../../shared/bridge'

/**
 * Which view the screen shows: the metrics, Explore on the filters of the row the author opened, or one analysis
 * opened from Explore. An analysis keeps the filters Explore was opened on, so going back finds Explore as it was.
 */
export type ScreenView =
  | { name: 'metrics' }
  | { name: 'explore'; filter: ObservabilityFilter }
  | { name: 'analysis'; filter: ObservabilityFilter; analysisId: string; label: string }
