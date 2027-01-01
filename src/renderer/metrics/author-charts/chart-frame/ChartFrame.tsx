import { ChartCard } from '../../chart-card'
import { ChartHeading } from '../../chart-heading'
import { useAuthorChartStyles } from '../author-charts.constants'
import { EmptyChart } from '../empty-chart'
import type { ChartFrameProps } from './chart-frame.types'

/** The frame of an author chart: its title and caption, its legend and plot, or its empty sentence. */
export function ChartFrame({ text, caption, legend, height, hasData, emptyText, children }: ChartFrameProps) {
  const styles = useAuthorChartStyles()
  return (
    <section aria-label={text.title} className={styles.section}>
      <ChartHeading title={text.title} caption={caption} />
      <ChartCard legend={legend} how={hasData ? text.how : undefined} height={hasData ? height : undefined}>
        {hasData ? children : <EmptyChart text={emptyText} />}
      </ChartCard>
    </section>
  )
}
