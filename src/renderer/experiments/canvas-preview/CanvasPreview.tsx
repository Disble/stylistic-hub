import { useStyles } from './canvas-preview.constants'
import { thumbsOf } from './canvas-preview.helpers'
import type { CanvasPreviewProps } from './canvas-preview.types'

/** The canvas in small: its dotted surface with each card drawn where it is, as a rectangle with a few lines. */
export function CanvasPreview({ cards }: CanvasPreviewProps) {
  const styles = useStyles()
  return (
    <div role="img" aria-label="The canvas in small" className={styles.surface}>
      {thumbsOf(cards ?? []).map(({ id, ...place }) => (
        <div key={id} className={styles.card} style={place}>
          <span className={`${styles.line} ${styles.title}`} />
          <span className={styles.line} />
          <span className={styles.line} />
        </div>
      ))}
    </div>
  )
}
