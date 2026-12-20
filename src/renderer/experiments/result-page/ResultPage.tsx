import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { DatasetHeader } from '../../datasets/dataset-header'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { ServerWaiting } from '../../ui/server-waiting'
import { useExperiment } from '../use-experiment'
import { NOT_DONE, WAITING, useStyles } from './result-page.constants'
import type { ResultPageProps } from './result-page.types'
import { TestResult } from './TestResult'

/**
 * The screens of what one test came to. A test of one part opens at its result, with the tabs for its text before and
 * now and for its steps; a test of several opens at the table of every part, each leading into its own result.
 * Everything is read from what the hub stored: the test's counts, the recorded analysis and what the replay recorded.
 */
export function ResultPage({ experimentId, testId, part, nav }: ResultPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const { detail, load } = useExperiment(experimentId)
  const test = detail?.tests.find(({ id }) => id === testId)
  if (load.waiting) return <ServerWaiting label={WAITING} />
  if (detail && test?.state === 'done' && test.result)
    return <TestResult experiment={detail} test={test} part={part} nav={nav} />
  const failure = load.error ?? (detail && !test ? 'This experiment has no such test.' : undefined)
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[
          { label: 'Experiments', onOpen: nav.list },
          { label: detail?.name ?? 'Experiment', onOpen: () => nav.page(experimentId) }
        ]}
        title="Test"
        description=""
      />
      <div className={styles.notices}>
        <MessageBar intent={failure ? 'error' : 'info'}>
          <MessageBarBody>{failure ?? NOT_DONE}</MessageBarBody>
        </MessageBar>
      </div>
    </div>
  )
}
