import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  dot: {
    flex: '0 0 8px',
    width: '8px',
    height: '8px',
    boxSizing: 'border-box',
    borderRadius: tokens.borderRadiusCircular
  },
  on: { backgroundColor: tokens.colorPaletteGreenForeground1 },
  off: { border: `1px solid ${tokens.colorNeutralForeground3}` }
})
