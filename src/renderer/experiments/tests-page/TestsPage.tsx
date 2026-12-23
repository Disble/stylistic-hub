import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useState } from 'react'
import { DatasetHeader } from '../../datasets/dataset-header'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { formatCost } from '../../metrics/format'
import { useServerLoad } from '../../server-ready'
import { ServerWaiting } from '../../ui/server-waiting'
import { spentOf } from '../experiment-figures'
import { isSpanTest } from '../test-verdict'
import { useExperiment } from '../use-experiment'
import { COLUMNS, DESCRIPTION, FOOT, WAITING, useStyles } from './tests-page.constants'
import { rowsOf } from './tests-page.helpers'
import type { Sources, TestsPageProps } from './tests-page.types'

/** Every test of an experiment in one table, newest first, with its verdict and the button that opens its result. */
export function TestsPage({ experimentId, nav }: TestsPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const { detail, load } = useExperiment(experimentId)
  const [read, setRead] = useState<{ ids: string; sources: Sources }>()
  const analyses = [
    ...new Set(detail?.tests.filter((test) => !isSpanTest(test)).map(({ analysisId }) => analysisId))
  ]
    .sort((a, b) => Number(a > b) - Number(a < b))
    .join(',')
  const reading = useServerLoad(
    useCallback(async () => {
      const ids = analyses === '' ? [] : analyses.split(',')
      const found = await Promise.all(
        ids.map((id) =>
          window.hub.observability.analysis(id).then(
            (analysis) => [id, analysis] as const,
            () => undefined
          )
        )
      )
      return { ids: analyses, sources: Object.fromEntries(found.filter((entry) => entry !== undefined)) }
    }, [analyses]),
    setRead
  )
  // The names come from analyses read for the tests as they are now, so the table never shows a half-read one.
  const current = read?.ids === analyses ? read.sources : undefined
  if (load.waiting || reading.waiting || (!current && !load.error && !reading.error))
    return <ServerWaiting label={WAITING} />
  const failure = load.error ?? reading.error
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[
          { label: 'Experiments', onOpen: nav.list },
          { label: detail?.name ?? 'Experiment', onOpen: () => nav.page(experimentId) },
          { label: 'All tests' }
        ]}
        title="Tests of this experiment"
        description={DESCRIPTION}
      />
      {failure && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {detail && current && (
        <div className={styles.body}>
          <p className={styles.small}>
            {detail.tests.length} stored {detail.tests.length === 1 ? 'test' : 'tests'} ·{' '}
            {formatCost(spentOf(detail.tests))} spent in total
          </p>
          <ExploreTable
            label="Tests"
            columns={COLUMNS}
            rows={rowsOf(detail, current, nav.result)}
            sorted=""
          />
          <p className={styles.small}>{FOOT}</p>
        </div>
      )}
    </div>
  )
}
