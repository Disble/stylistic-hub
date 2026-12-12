import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the screen. */
export const useStyles = makeStyles({
  empty: { padding: '24px 28px' },
  title: {
    margin: '0 0 12px',
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold
  },
  text: { margin: 0, color: tokens.colorNeutralForeground2 }
})
