import { useState } from 'react'
import { StepsInspector } from '../../metrics/analysis-view'
import { ViewTabs } from '../../ui/view-tabs'
import { partIn } from './result-page.helpers'
import { STEP_EMPTY, STEP_SOURCES, useStyles } from './result-page.constants'
import type { PartTabProps, StepSource } from './result-page.types'

/**
 * The steps of one part as the shared Metrics inspector draws them: the replay the test recorded, which it opens on,
 * and the recorded analysis the test replayed it against, each read from its own record and showing only this part.
 */
export function StepDetailTab({ view, result }: PartTabProps) {
  const styles = useStyles()
  const [source, setSource] = useState<StepSource>('replay')
  const detail = source === 'replay' ? view.replay : view.recorded
  const record = { ...detail, spans: partIn(detail, result)?.spans ?? [] }
  return (
    <>
      <ViewTabs className={styles.sources} tabs={STEP_SOURCES} selected={source} onSelect={setSource} />
      <StepsInspector detail={record} empty={STEP_EMPTY[source]} />
    </>
  )
}
