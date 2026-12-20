import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import type { ExperimentNav } from '../experiment-nav'

/** What the screen of every test of an experiment needs. */
export interface TestsPageProps {
  experimentId: string
  nav: ExperimentNav
}

/** The analyses the tests replayed, by id; one the record no longer holds is absent. */
export type Sources = Record<string, ObservabilityAnalysisDetail>
