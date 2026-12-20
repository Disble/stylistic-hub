import { mergeClasses } from '@fluentui/react-components'
import { useCanvasView } from '../use-canvas-view'
import { DOT_GAP, ZOOM_STEP, useStyles } from './canvas-surface.constants'
import type { CanvasSurfaceProps } from './canvas-surface.types'
import { ZoomControls } from './ZoomControls'

/**
 * The surface the cards sit on: a dotted plane that pans when dragged and zooms with the wheel or the strip at its
 * corner. The cards are drawn in canvas pixels inside one layer that is moved and scaled as a whole (a CSS transform),
 * so nothing about a card changes with the view.
 */
export function CanvasSurface({ bounds, children, empty }: CanvasSurfaceProps) {
  const styles = useStyles()
  const { viewport, view, panning, handlers, zoomBy, fit } = useCanvasView(bounds)
  return (
    <div
      ref={viewport}
      role="region"
      aria-label="Canvas"
      className={mergeClasses(styles.viewport, panning && styles.panning)}
      style={{
        backgroundSize: `${DOT_GAP * view.zoom}px ${DOT_GAP * view.zoom}px`,
        backgroundPosition: `${view.x}px ${view.y}px`
      }}
      {...handlers}
    >
      <div
        data-testid="canvas-layer"
        className={styles.layer}
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
      >
        {children}
      </div>
      {empty && <div className={styles.empty}>{empty}</div>}
      {!empty && (
        <ZoomControls
          zoom={view.zoom}
          onZoomIn={() => zoomBy(ZOOM_STEP)}
          onZoomOut={() => zoomBy(1 / ZOOM_STEP)}
          onFit={fit}
        />
      )}
    </div>
  )
}
