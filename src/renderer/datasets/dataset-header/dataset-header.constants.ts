import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes added to the Explore band: the pill at its top right corner and the heading's width. */
export const useStyles = makeStyles({
  band: { position: 'relative' },
  heading: { flex: '1 1 420px', maxWidth: '760px' },
  pill: { position: 'absolute', top: '20px', right: '32px' },
  description: { margin: 0, color: tokens.colorNeutralForeground2 }
})
