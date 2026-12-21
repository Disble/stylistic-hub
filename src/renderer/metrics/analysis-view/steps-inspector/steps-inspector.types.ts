import type { ObservabilityAnalysisDetail } from '../../../../shared/bridge'

/** What the shared steps inspector needs: the record to show and, optionally, what an empty record says. */
export interface StepsInspectorProps {
  /** One analysis as the record holds it, whole or the part a screen is about. */
  detail: ObservabilityAnalysisDetail
  /** Said in place of the steps when the record holds none; the analysis view's wording by default. */
  empty?: string
}
