import { useStyles } from './canvas-links.constants'
import { linksOf } from './canvas-links.helpers'
import type { CanvasLinksProps } from './canvas-links.types'

/**
 * The thin lines that join the cards of a test's row to what they belong to, drawn as one SVG layer under the cards
 * from their stored places. The strokes keep their width when the canvas is zoomed.
 */
export function CanvasLinks({ cards }: CanvasLinksProps) {
  const styles = useStyles()
  return (
    <svg aria-hidden="true" data-testid="canvas-links" className={styles.layer}>
      {linksOf(cards).map((link) => (
        <line
          key={`${link.x1}|${link.y1}|${link.x2}|${link.y2}`}
          className={styles.line}
          vectorEffect="non-scaling-stroke"
          {...link}
        />
      ))}
    </svg>
  )
}
