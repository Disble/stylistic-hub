import { makeStyles, tokens } from '@fluentui/react-components'

/** Says the switch is not for this step alone. */
export const FAST_MODE_SCOPE = 'Applies to every step whose model supports it.'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  control: { display: 'flex', flexDirection: 'column', gap: '4px' },
  scope: { margin: 0, color: tokens.colorNeutralForeground2 }
})
