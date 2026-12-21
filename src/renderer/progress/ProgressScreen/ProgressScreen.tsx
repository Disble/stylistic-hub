import { AuthorCharts } from '../../metrics/author-charts'
import { comparedWith } from '../../metrics/period'
import { RecordPage } from '../../metrics/record-page'
import { useAuthor, useDocuments } from '../../metrics/use-metrics'
import { usePeriodFilter } from '../../metrics/use-period-filter'
import { ScreenLink } from '../../ui/screen-link'
import { ServerWaiting } from '../../ui/server-waiting'
import { DESCRIPTION, TO_METRICS, WAITING, useStyles } from './progress-screen.constants'
import type { ProgressScreenProps } from './progress-screen.types'

/**
 * The Progress screen, for the writer: how the suggestions of a period landed (accepted each week, per 1,000 words,
 * per category), with the period and document filters of Metrics and a link there for what it cost.
 */
export function ProgressScreen({ onOpenMetrics }: ProgressScreenProps) {
  const styles = useStyles()
  const { range, documentKey, header } = usePeriodFilter()
  const author = useAuthor(range, documentKey)
  const documents = useDocuments(range)
  const failure = author.error ?? documents.error
  if (author.waiting && !failure) return <ServerWaiting label={WAITING} />

  return (
    <RecordPage
      title="Progress"
      description={DESCRIPTION}
      {...header}
      documents={documents.value ?? []}
      failure={failure}
    >
      <div className={styles.body}>
        {author.value && <AuthorCharts author={author.value} against={comparedWith(range)} />}
        {onOpenMetrics && (
          <ScreenLink className={styles.toMetrics} onClick={onOpenMetrics}>
            {TO_METRICS}
          </ScreenLink>
        )}
      </div>
    </RecordPage>
  )
}
