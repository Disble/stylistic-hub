import { ToggleButton, mergeClasses } from '@fluentui/react-components'
import { MetricsChart } from '../metrics-chart'
import { useStyles } from './chart-section.constants'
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
        <div role="group" aria-label="Measure" className={styles.group}>
          <ToggleButton
            size="small"
            checked={measure === 'tokens'}
            onClick={() => onMeasure('tokens')}
            className={mergeClasses(styles.button, styles.first)}
          >
            Tokens
          </ToggleButton>
          <ToggleButton
            size="small"
            checked={measure === 'cost'}
            onClick={() => onMeasure('cost')}
            className={mergeClasses(styles.button, styles.last)}
          >
            Cost
          </ToggleButton>
        </div>
      </div>
      <MetricsChart series={series} range={range} measure={measure} />
    </section>
  )
}
