import { makeStyles, tokens } from '@fluentui/react-components'

/** What the switch says beside itself. */
export const STATE_LABEL = { on: 'On', off: 'Off' } as const

/** Griffel classes from the Stylistic theme tokens: the title and its line on the left, the switch on the right. */
export const useStyles = makeStyles({
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '24px',
    padding: '16px 0',
    '&:not(:last-child)': { borderBottom: `1px solid ${tokens.colorNeutralStroke3}` }
  },
  title: { fontWeight: tokens.fontWeightSemibold },
  description: { color: tokens.colorNeutralForeground2 },
  // The row's own 16px of padding is the space around the switch; Fluent's 44px-high hit area stays.
  switch: { flex: '0 0 auto' }
})
