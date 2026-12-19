import { useStyles } from './empty-chart.constants'

/** What a chart shows in its card when its period has nothing to draw. */
export function EmptyChart({ text }: { text: string }) {
  const styles = useStyles()
  return (
    <p role="status" className={styles.empty}>
      {text}
    </p>
  )
}
