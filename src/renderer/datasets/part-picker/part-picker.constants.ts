import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: a row of two-line buttons, the open part marked in blue. */
export const useStyles = makeStyles({
  row: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  part: {
    minHeight: '44px',
    padding: '4px 14px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    font: 'inherit',
    lineHeight: '18px',
    textAlign: 'left',
    cursor: 'pointer'
  },
  open: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2 },
  name: { display: 'block' },
  nameOpen: { fontWeight: tokens.fontWeightSemibold },
  count: {
    display: 'block',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  }
})
