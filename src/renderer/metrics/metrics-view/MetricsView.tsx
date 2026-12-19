import { MessageBar, MessageBarBody, Text } from '@fluentui/react-components'
import { useState } from 'react'
import { ServerWaiting } from '../../ui/server-waiting'
import { AuthorCharts } from '../author-charts'
import { ChartSection } from '../chart-section'
import { ExploreCards } from '../explore-cards'
import { MetricsBreakdown, rowFilter } from '../metrics-breakdown'
import { MetricsHeader } from '../metrics-header'
import type { Measure } from '../metrics-chart'
import { DEFAULT_PERIOD, customRange, periodRange, rangeDays, type CustomDays, type Period } from '../period'
import { useAuthor, useBreakdown, useOverview, type Dimension } from '../use-metrics'
import { EMPTY, WAITING, useStyles } from './metrics-view.constants'
import type { MetricsViewProps } from './metrics-view.types'

/**
 * The Metrics view: what the analyses of a period cost, per day and split by step, model, document, prompt version
 * or case, with how each figure moved against the period before.
 */
export function MetricsView({ onOpenExplore }: MetricsViewProps) {
  const styles = useStyles()
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD)
  const [range, setRange] = useState(() => periodRange(DEFAULT_PERIOD, new Date()))
  const [days, setDays] = useState<CustomDays>({ from: '', to: '' })
  const [documentKey, setDocumentKey] = useState<string>()
  const [measure, setMeasure] = useState<Measure>('tokens')
  const [dimension, setDimension] = useState<Dimension>('document')
  const overview = useOverview(range, documentKey)
  const breakdown = useBreakdown(range, documentKey, dimension)
  const author = useAuthor(range, documentKey)
  const failure = overview.error ?? breakdown.error ?? author.error
  if (overview.waiting && !failure) return <ServerWaiting label={WAITING} />

  const data = overview.value
  const totals = data?.totals
  const empty = !!totals && totals.requests === 0 && totals.suggestions === 0
  const length = rangeDays(range)
  const against = length ? (length === 1 ? 'day before' : `${length} days before`) : undefined

  return (
    <div className={styles.screen}>
      <MetricsHeader
        period={period}
        onPeriod={(next) => {
          setPeriod(next)
          // Custom keeps what is shown until both of its days are set, and asks for them again when they still are.
          const custom = next === 'Custom' ? customRange(days.from, days.to) : undefined
          if (next !== 'Custom') setRange(periodRange(next, new Date()))
          else if (custom) setRange(custom)
        }}
        days={days}
        onDay={(which, value) => {
          const next = { ...days, [which]: value }
          setDays(next)
          const chosen = customRange(next.from, next.to)
          if (chosen) setRange(chosen)
        }}
        documents={data?.documents ?? []}
        documentKey={documentKey}
        onDocument={setDocumentKey}
      />
      {failure && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        </div>
      )}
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
          {author.value && <AuthorCharts author={author.value} against={against} />}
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
    </div>
  )
}
