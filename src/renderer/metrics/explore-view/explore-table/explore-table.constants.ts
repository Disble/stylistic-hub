import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the card, the table and the cells of the Explore mockup. */
export const useStyles = makeStyles({
  card: {
    padding: '0 20px 4px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2,
    overflowX: 'auto'
  },
  table: { minWidth: '900px', fontVariantNumeric: 'tabular-nums' },
  head: { minHeight: 'unset', borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
  headCell: {
    height: 'auto',
    boxSizing: 'border-box',
    padding: '12px 8px',
    fontWeight: tokens.fontWeightRegular
  },
  // Fluent wraps a header's content in a box 32px tall; the mockup's header is as tall as its text.
  headBox: { minHeight: 'unset', height: 'auto', padding: 0, lineHeight: tokens.lineHeightBase300 },
  sort: {
    border: 0,
    background: 'transparent',
    padding: 0,
    font: 'inherit',
    color: 'inherit',
    cursor: 'pointer',
    ':hover': { color: tokens.colorBrandForeground1 }
  },
  sorted: { fontWeight: tokens.fontWeightSemibold },
  row: {
    minHeight: 'unset',
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
    ':hover': { backgroundColor: tokens.colorNeutralBackground2 }
  },
  cell: { height: 'auto', boxSizing: 'border-box', padding: '12px 8px' },
  first: { paddingLeft: 0 },
  last: { paddingRight: 0 },
  right: { textAlign: 'right', justifyContent: 'flex-end' },
  clip: {
    maxWidth: 0,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    color: tokens.colorNeutralForeground2
  },
  status: { display: 'inline-flex', alignItems: 'center', columnGap: '6px' },
  mark: { width: '8px', height: '8px', borderRadius: tokens.borderRadiusSmall },
  round: { borderRadius: tokens.borderRadiusCircular },
  success: { backgroundColor: tokens.colorPaletteGreenForeground1 },
  danger: { backgroundColor: tokens.colorStatusDangerBackground3 },
  warning: { backgroundColor: tokens.colorStatusWarningForeground1 },
  brand: { backgroundColor: tokens.colorBrandBackground },
  neutral: { backgroundColor: tokens.colorNeutralForeground3 },
  from: { textDecorationLine: 'line-through', color: tokens.colorNeutralForeground2 },
  to: { fontWeight: tokens.fontWeightSemibold }
})
