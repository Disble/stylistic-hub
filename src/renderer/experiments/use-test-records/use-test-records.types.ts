import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'

/** The two analyses a test is read against; absent until both are read. */
export interface TestRecords {
  /** The analysis the test replayed, as the author's record keeps it. */
  recorded?: ObservabilityAnalysisDetail
  /** What the replay recorded, under the test's id. */
  replay?: ObservabilityAnalysisDetail
}
