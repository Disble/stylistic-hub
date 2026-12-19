import { Text } from '@fluentui/react-components'
import { useState } from 'react'
import { ScreenLink } from '../../ui/screen-link'
import { ServerWaiting } from '../../ui/server-waiting'
import { ChartSection } from '../chart-section'
import { ExploreCards } from '../explore-cards'
import { MetricsBreakdown, rowFilter } from '../metrics-breakdown'
import type { Measure } from '../metrics-chart'
import { comparedWith } from '../period'
import { RecordPage } from '../record-page'
import { useBreakdown, useOverview, type Dimension } from '../use-metrics'
import { usePeriodFilter } from '../use-period-filter'
import { DESCRIPTION, EMPTY, TO_PROGRESS, WAITING, useStyles } from './metrics-view.constants'
import type { MetricsViewProps } from './metrics-view.types'

/**
 * The Metrics view: what the analyses of a period cost, per day and split by step, model, document, prompt version
 * or case, with how each figure moved against the period before. How the suggestions landed is in Progress.
 */
export function MetricsView({ onOpenExplore, onOpenProgress }: MetricsViewProps) {
  const styles = useStyles()
  const { range, documentKey, header } = usePeriodFilter()
  const [measure, setMeasure] = useState<Measure>('tokens')
  const [dimension, setDimension] = useState<Dimension>('document')
  const overview = useOverview(range, documentKey)
  const breakdown = useBreakdown(range, documentKey, dimension)
  const failure = overview.error ?? breakdown.error
  if (overview.waiting && !failure) return <ServerWaiting label={WAITING} />

  const data = overview.value
  const totals = data?.totals
  const empty = !!totals && totals.requests === 0 && totals.suggestions === 0
  const against = comparedWith(range)

  return (
    <RecordPage
      title="Metrics"
      description={DESCRIPTION}
      {...header}
      documents={data?.documents ?? []}
      failure={failure}
    >
      {empty && (
        <div role="status" className={styles.empty}>
          <Text className={styles.emptyTitle}>{EMPTY.title}</Text>
          <Text className={styles.hint}>{EMPTY.hint}</Text>
        </div>
      )}
      {data && totals && !empty && (
        <div className={styles.body}>
          <ExploreCards
            counts={{ analyses: totals.analyses, requests: totals.requests, suggestions: totals.suggestions }}
            filter={{ ...range, ...(documentKey && { documentKey }) }}
            onOpen={onOpenExplore}
          />
          <ScreenLink className={styles.toProgress} onClick={onOpenProgress}>
            {TO_PROGRESS}
          </ScreenLink>
          <ChartSection
            measure={measure}
            onMeasure={setMeasure}
            totals={totals}
            previous={data.previous}
            against={against}
            series={data.series}
            range={range}
          />
          <MetricsBreakdown
            breakdown={breakdown.value}
            dimension={dimension}
            range={range}
            pending={totals.suggestions - totals.accepted - totals.rejected}
            against={against}
            onSelect={setDimension}
            onOpen={(opened, key) => onOpenExplore(rowFilter(opened, key, range, documentKey))}
          />
        </div>
      )}
    </RecordPage>
  )
}
