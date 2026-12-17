import { makeStyles } from '@fluentui/react-components'

/**
 * Griffel classes. The notice takes a whole line of its container and may shrink below its text's width, so inside
 * a card's wrapping row of actions it wraps its sentence instead of reaching past the card's padding.
 */
export const useStyles = makeStyles({
  notice: { flexBasis: '100%', minWidth: 0 }
})
