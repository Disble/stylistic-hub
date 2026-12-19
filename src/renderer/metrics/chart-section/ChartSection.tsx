import { ButtonGroup } from '../../ui/button-group'
import { ChartHeading } from '../chart-heading'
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
      <ChartHeading
        title={measure === 'cost' ? 'Cost per day' : 'Tokens per day'}
        caption={totalsLine(measure, totals, previous, against)}
        action={
          <ButtonGroup
            aria-label="Measure"
            size="small"
            options={MEASURES}
            value={measure}
            onChange={onMeasure}
          />
        }
      />
      <MetricsChart series={series} range={range} measure={measure} />
    </section>
  )
}
