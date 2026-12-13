import { makeStyles, tokens } from '@fluentui/react-components'

/** The button that puts every switch back to the recommended setting. */
export const RESTORE = 'Restore recommended settings'

/** Griffel classes: the bordered list of the approved mockup, one row per group, the switch on the right. */
export const useStyles = makeStyles({
  control: { display: 'flex', flexDirection: 'column', gap: '16px' },
  list: {
    display: 'flex',
    flexDirection: 'column',
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    borderRadius: '8px'
  },
  row: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: '12px 14px',
    '&:not(:last-child)': { borderBottom: `1px solid ${tokens.colorNeutralStroke3}` }
  },
  label: { fontWeight: tokens.fontWeightSemibold },
  description: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  switch: { flex: '0 0 40px', width: '40px', padding: 0, marginTop: '2px', '> label': { display: 'none' } },
  restore: { alignSelf: 'flex-start' }
})
