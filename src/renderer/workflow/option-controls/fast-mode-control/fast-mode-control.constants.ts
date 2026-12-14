import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the fast-mode row of the approved mockup. */
export const useStyles = makeStyles({
  control: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: '16px',
    borderTop: `1px solid ${tokens.colorNeutralStroke3}`
  },
  label: { fontWeight: tokens.fontWeightSemibold },
  description: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  switch: { flex: '0 0 40px', width: '40px', padding: 0, marginTop: '2px', '> label': { display: 'none' } }
})
