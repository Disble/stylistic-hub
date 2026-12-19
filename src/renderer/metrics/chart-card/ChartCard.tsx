import { mergeClasses } from '@fluentui/react-components'
import { cloneElement, isValidElement, type ReactElement } from 'react'
import { useStyles } from './chart-card.constants'
import type { ChartCardProps } from './chart-card.types'
import { useBoxWidth } from './use-box-width'

/**
 * The card of a chart: its legend, the chart itself and, under it, a line that says how to read it. The chart takes
 * the width of the card each time the card changes width: a chart of the library measures its box only when its
 * own props change, so a resized or maximized window left it at its old width.
 */
export function ChartCard({ legend, how, height, plotClassName, children }: ChartCardProps) {
  const styles = useStyles()
  const [plot, plotWidth] = useBoxWidth<HTMLDivElement>()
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
      <div
        ref={plot}
        className={mergeClasses(styles.plot, plotClassName)}
        style={height === undefined ? undefined : { height: `${height}px` }}
      >
        {isValidElement(children) && plotWidth !== undefined
          ? cloneElement(children as ReactElement<{ width?: number }>, { width: plotWidth })
          : children}
      </div>
      {how && <p className={styles.how}>{how}</p>}
    </div>
  )
}
