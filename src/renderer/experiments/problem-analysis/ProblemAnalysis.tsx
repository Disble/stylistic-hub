import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useState } from 'react'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { RecordedAnalysis } from '../../datasets/recorded-analysis'
import { useServerLoad } from '../../server-ready'
import { ServerWaiting } from '../../ui/server-waiting'
import { openedOf } from './problem-analysis.helpers'
import type { ProblemAnalysisProps } from './problem-analysis.types'

/**
 * The Datasets screens of the analysis an experiment starts from, opened at its suggestion: the analysis with the
 * suggestion's part selected, or, with `suggestion`, the screen of why it was made. The breadcrumb leads back to
 * the experiment.
 */
export function ProblemAnalysis({ problem, from, suggestion, onBack }: ProblemAnalysisProps) {
  const [detail, setDetail] = useState<ObservabilityAnalysisDetail>()
  const load = useServerLoad(
    useCallback(() => window.hub.observability.analysis(problem.analysisId), [problem.analysisId]),
    setDetail
  )
  if (load.waiting) return <ServerWaiting label="Reading the recorded analysis…" />
  if (!detail)
    return (
      <MessageBar intent="error">
        <MessageBarBody>{load.error}</MessageBarBody>
      </MessageBar>
    )
  return (
    <RecordedAnalysis
      opened={openedOf(detail)}
      from={from}
      initial={{
        partKey: `${problem.chunkId}|${problem.part}`,
        suggestionId: problem.suggestionId,
        showing: suggestion
      }}
      onBack={onBack}
    />
  )
}
