import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useMemo, useState } from 'react'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { MarkedText } from '../../datasets/marked-text'
import { useServerLoad } from '../../server-ready'
import { NOT_RECORDED, READING, useStyles } from './problem-step.constants'
import { captionOf, findProblem } from './problem-step.helpers'
import type { RecordedProblemProps } from './problem-step.types'

/** The suggestion in its text, read from the record: the words it changes, what the author decided, and where it is. */
export function RecordedProblem({ problem, onOpenAnalysis }: RecordedProblemProps) {
  const styles = useStyles()
  const [detail, setDetail] = useState<ObservabilityAnalysisDetail>()
  const load = useServerLoad(
    useCallback(() => window.hub.observability.analysis(problem.analysisId), [problem.analysisId]),
    setDetail
  )
  const found = useMemo(() => (detail ? findProblem(detail, problem) : undefined), [detail, problem])
  if (load.error)
    return (
      <MessageBar intent="error">
        <MessageBarBody>{load.error}</MessageBarBody>
      </MessageBar>
    )
  if (!detail) return <p className={styles.quiet}>{READING}</p>
  if (!found) return <p className={styles.quiet}>{NOT_RECORDED}</p>
  return (
    <>
      {found.paragraph && (
        <div className={styles.text}>
          <MarkedText paragraph={found.paragraph} selectedId={undefined} decisions />
        </div>
      )}
      <div className={styles.foot}>
        <div className={styles.caption}>{captionOf(found)}</div>
        <div className={styles.buttons}>
          <Button onClick={() => onOpenAnalysis(false)}>Open analysis</Button>
          <Button onClick={() => onOpenAnalysis(true)}>Open suggestion</Button>
        </div>
      </div>
    </>
  )
}
