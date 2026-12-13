import { makeStyles } from '@fluentui/react-components'

/** Griffel classes: the canvas and the panel fill what is left under the header, side by side. */
export const useStyles = makeStyles({
  board: { flex: '1 1 auto', minHeight: 0, minWidth: 0, display: 'flex', alignItems: 'stretch' }
})
