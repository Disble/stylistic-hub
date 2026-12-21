import { Tab, TabList } from '@fluentui/react-components'
import { useState } from 'react'
import { StepsInspector } from '../../metrics/analysis-view'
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
      <TabList
        className={styles.sources}
        selectedValue={source}
        onTabSelect={(_event, data) => setSource(data.value as StepSource)}
      >
        {STEP_SOURCES.map(([value, title]) => (
          <Tab key={value} value={value}>
            {title}
          </Tab>
        ))}
      </TabList>
      <StepsInspector detail={record} empty={STEP_EMPTY[source]} />
    </>
  )
}
