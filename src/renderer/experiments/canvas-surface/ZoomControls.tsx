import { Button, mergeClasses } from '@fluentui/react-components'
import { useStyles } from './canvas-surface.constants'
import type { ZoomControlsProps } from './canvas-surface.types'

/** The strip at the surface's corner: zoom out, the zoom as a percentage, zoom in, and fit every card in view. */
export function ZoomControls({ zoom, onZoomIn, onZoomOut, onFit }: ZoomControlsProps) {
  const styles = useStyles()
  return (
    <div role="group" aria-label="Zoom" className={styles.controls}>
      <Button
        appearance="subtle"
        size="small"
        className={styles.control}
        aria-label="Zoom out"
        onClick={onZoomOut}
      >
        −
      </Button>
      <span aria-label="Zoom level" className={styles.percent}>
        {Math.round(zoom * 100)}%
      </span>
      <Button
        appearance="subtle"
        size="small"
        className={styles.control}
        aria-label="Zoom in"
        onClick={onZoomIn}
      >
        +
      </Button>
      <Button
        appearance="subtle"
        size="small"
        className={mergeClasses(styles.control, styles.last)}
        onClick={onFit}
      >
        Fit
      </Button>
    </div>
  )
}
