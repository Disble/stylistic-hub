import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import type { OpenedAnalysis } from '../../datasets/DatasetsScreen/datasets-screen.types'
import { formatLocalDay, formatMoment } from '../../metrics/format'
import { BEFORE_RECORD } from '../../metrics/explore-view/explore-lists'
import { rowName } from '../../metrics/metrics-breakdown'

/** The first instant a step of the analysis started: when the analysis did; nothing for one the record has no steps of. */
export function startedOf({ spans }: ObservabilityAnalysisDetail): string | undefined {
  return spans.map(({ startedAt }) => startedAt).sort((a, b) => Number(a > b) - Number(a < b))[0]
}

/** An analysis as the Datasets screens name it: its document, and the moment and day it started. */
export function openedOf(detail: ObservabilityAnalysisDetail): OpenedAnalysis {
  const started = startedOf(detail)
  return {
    analysisId: detail.analysisId,
    title: rowName('document', detail.documentKey, detail.documentTitle),
    moment: started ? formatMoment(started) : BEFORE_RECORD,
    day: started ? formatLocalDay(started) : BEFORE_RECORD
  }
}
