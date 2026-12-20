import { NO_CARDS, useStyles } from './canvas-preview.constants'
import { miniatureOf } from './canvas-preview.helpers'
import type { CanvasPreviewProps } from './canvas-preview.types'

/** The canvas in small: its dotted surface with each card drawn where it is, as a rectangle with a few lines. */
export function CanvasPreview({ cards }: CanvasPreviewProps) {
  const styles = useStyles()
  const { thumbs, links } = miniatureOf(cards ?? [])
  return (
    <div role="img" aria-label="The canvas in small" className={styles.surface}>
      <svg aria-hidden="true" className={styles.links}>
        {links.map((link) => (
          <line key={`${link.x1}|${link.y1}|${link.x2}|${link.y2}`} className={styles.link} {...link} />
        ))}
      </svg>
      {thumbs.length === 0 && <span className={styles.empty}>{NO_CARDS}</span>}
      {thumbs.map(({ id, ...place }) => (
        <div key={id} className={styles.card} style={place}>
          <span className={`${styles.line} ${styles.title}`} />
          <span className={styles.line} />
          <span className={styles.line} />
        </div>
      ))}
    </div>
  )
}
