import { ButtonGroup } from '../../ui/button-group'
import { MetricsChart } from '../metrics-chart'
import { MEASURES, useStyles } from './chart-section.constants'
import { totalsLine } from './chart-section.helpers'
import type { ChartSectionProps } from './chart-section.types'

/** The chart of the period: its title and totals, the Tokens/Cost switch, and the bars of each day. */
export function ChartSection({
  measure,
  onMeasure,
  totals,
  previous,
  against,
  series,
  range
}: ChartSectionProps) {
  const styles = useStyles()
  return (
    <section aria-label="Tokens and cost" className={styles.section}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.title}>{measure === 'cost' ? 'Cost per day' : 'Tokens per day'}</h2>
          <span className={styles.caption}>{totalsLine(measure, totals, previous, against)}</span>
        </div>
        <ButtonGroup
          aria-label="Measure"
          size="small"
          options={MEASURES}
          value={measure}
          onChange={onMeasure}
        />
      </div>
      <MetricsChart series={series} range={range} measure={measure} />
    </section>
  )
}
