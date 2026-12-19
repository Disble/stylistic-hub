import { useStyles } from './chart-card.constants'
import type { ChartCardProps } from './chart-card.types'

/** The card of a chart: its legend, the chart itself and, under it, a line that says how to read it. */
export function ChartCard({ legend, how, height, children }: ChartCardProps) {
  const styles = useStyles()
  return (
    <div className={styles.card}>
      <div className={styles.legend}>
        {legend.map(({ name, color, shape }) => (
          <span key={name} className={styles.legendItem}>
            {shape === 'line' ? (
              <span aria-hidden="true" className={styles.line} style={{ backgroundColor: color }}>
                <span className={styles.dot} style={{ backgroundColor: color }} />
              </span>
            ) : (
              <span aria-hidden="true" className={styles.swatch} style={{ backgroundColor: color }} />
            )}
            {name}
          </span>
        ))}
      </div>
      <div className={styles.plot} style={height === undefined ? undefined : { height: `${height}px` }}>
        {children}
      </div>
      {how && <p className={styles.how}>{how}</p>}
    </div>
  )
}
