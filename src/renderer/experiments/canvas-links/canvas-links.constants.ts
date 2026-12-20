import { makeStyles, tokens } from '@fluentui/react-components'

/** How far left of the side column the line that runs along it sits, in canvas pixels. */
export const TRUNK_GAP = 25

/** Griffel classes: the layer is a point that its lines overflow from, under the cards and out of the way of a drag. */
export const useStyles = makeStyles({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '1px',
    height: '1px',
    overflow: 'visible',
    pointerEvents: 'none'
  },
  line: { stroke: tokens.colorNeutralForeground3, strokeWidth: 1 }
})
