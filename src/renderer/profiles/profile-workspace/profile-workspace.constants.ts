import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the workspace. */
export const useStyles = makeStyles({
  root: {
    display: 'flex',
    height: '100%',
    minHeight: 0,
    // The design sets the whole screen in Segoe UI Variable Text, a touch narrower than Segoe UI.
    fontFamily: "'Segoe UI Variable Text', 'Segoe UI', sans-serif",
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1
  },
  main: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' },
  body: { flexGrow: 1, minHeight: 0, display: 'flex' }
})
