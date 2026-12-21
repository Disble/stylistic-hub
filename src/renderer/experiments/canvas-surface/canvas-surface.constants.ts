import { makeStyles, tokens } from '@fluentui/react-components'
import type { View } from './canvas-surface.types'

/** The least and the most the canvas can be magnified. */
export const ZOOM_RANGE = { min: 0.25, max: 2 } as const

/** How much a press of + or − changes the zoom, as a factor. */
export const ZOOM_STEP = 1.25

/** How much a turn of the wheel changes the zoom: the factor is `exp(-deltaY × this)`. */
export const WHEEL_SENSITIVITY = 0.0015

/** The space kept around the cards when they are fitted in view, in screen pixels. */
export const FIT_PADDING = 48

/** The distance between two dots of the surface, in canvas pixels. */
export const DOT_GAP = 20

/** How much the canvas is magnified when it opens: the 80% the mockups are drawn at. */
export const START_ZOOM = 0.8

/** Where the canvas starts: a little in from the corner, at the start zoom. */
export const START_VIEW: View = { x: 40, y: 40, zoom: START_ZOOM }

/** How far in from the corner of the surface the cards' area starts when the canvas opens, in screen pixels. */
export const START_INSET = { x: 16, y: 40 } as const

/** Griffel classes: the surface the cards sit on, its zoom strip and what it says when empty. */
export const useStyles = makeStyles({
  viewport: {
    position: 'relative',
    flex: '1 1 auto',
    minHeight: 0,
    overflow: 'hidden',
    cursor: 'grab',
    touchAction: 'none',
    userSelect: 'none',
    backgroundColor: tokens.colorNeutralBackground2,
    backgroundImage: `radial-gradient(${tokens.colorNeutralStroke1} 1px, transparent 1px)`
  },
  panning: { cursor: 'grabbing' },
  layer: { position: 'absolute', top: 0, left: 0, transformOrigin: '0 0' },
  empty: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none'
  },
  controls: {
    position: 'absolute',
    left: '24px',
    bottom: '16px',
    display: 'flex',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow2,
    cursor: 'default'
  },
  // The strip's cells are divided by thin lines, as the mockup draws it, so its buttons are flat and square.
  control: {
    minWidth: '32px',
    height: '32px',
    borderRadius: 0,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`
  },
  last: { borderRight: 'none', fontWeight: tokens.fontWeightSemibold },
  percent: {
    minWidth: '48px',
    lineHeight: '32px',
    textAlign: 'center',
    fontSize: tokens.fontSizeBase300,
    fontVariantNumeric: 'tabular-nums',
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`
  }
})
