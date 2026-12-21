import type { ObservabilityAnalysisDetail } from '../../../../shared/bridge'

/** What the shared text inspector of an analysis needs: the record to show. */
export interface TextInspectorProps {
  /** One analysis as the record holds it, whose parts and stored text are shown. */
  detail: ObservabilityAnalysisDetail
}
