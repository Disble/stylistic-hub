import { useStyles } from './chart-heading.constants'
import type { ChartHeadingProps } from './chart-heading.types'

/** The title of a chart, the line under it, and an optional control at its right. */
export function ChartHeading({ title, caption, action }: ChartHeadingProps) {
  const styles = useStyles()
  return (
    <div className={styles.head}>
      <div>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.caption}>{caption}</span>
      </div>
      {action}
    </div>
  )
}
