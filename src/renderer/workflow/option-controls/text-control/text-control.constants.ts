import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  control: { display: 'flex', flexDirection: 'column', gap: '6px' },
  count: { color: tokens.colorNeutralForeground2 }
})
