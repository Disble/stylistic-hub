import { makeStyles, tokens } from '@fluentui/react-components'

/** Said for an option of a kind this hub does not know. */
export const UPDATE_HUB = 'Update the hub to change this.'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  control: { display: 'flex', flexDirection: 'column', gap: '2px' },
  muted: { color: tokens.colorNeutralForeground2 }
})
