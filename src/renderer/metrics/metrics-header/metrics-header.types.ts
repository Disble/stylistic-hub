import type { ObservabilityBreakdownRow } from '../../../shared/bridge'
import type { CustomDays, Period } from '../period'

/** What the header of the Metrics view needs from the view. */
export interface MetricsHeaderProps {
  period: Period
  onPeriod: (period: Period) => void
  /** One row per document of the period: the options of the document filter. */
  documents: ObservabilityBreakdownRow[]
  /** The selected document; undefined for all of them. */
  documentKey: string | undefined
  /** The first and last day (`YYYY-MM-DD`) typed for Custom; empty until set. */
  days: CustomDays
  onDay: (which: keyof CustomDays, value: string) => void
  onDocument: (documentKey: string | undefined) => void
}
