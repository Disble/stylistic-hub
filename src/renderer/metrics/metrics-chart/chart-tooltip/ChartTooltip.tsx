import { formatCost, formatTokens } from '../../format'
import { useStyles } from './chart-tooltip.constants'
import type { ChartTooltipProps } from './chart-tooltip.types'

/** The tooltip of one day of the chart: the day, and each kind of its stack with its colour, name and value. */
export function ChartTooltip({ bar, measure }: ChartTooltipProps) {
  const styles = useStyles()
  const format = measure === 'cost' ? formatCost : formatTokens
  return (
    <div className={styles.root}>
      <span className={styles.day}>{bar.xAxisPoint as string}</span>
      <ul className={styles.list}>
        {bar.chartData.map((point) => (
          <li key={point.legend} className={styles.row}>
            <span aria-hidden="true" className={styles.swatch} style={{ backgroundColor: point.color }} />
            <span className={styles.name}>{point.legend}</span>
            <span className={styles.value}>{format(Number(point.data))}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
