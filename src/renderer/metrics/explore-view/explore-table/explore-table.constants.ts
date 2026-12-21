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
  // Inside another card the table has no border, shadow or padding of its own: one frame, not two.
  bare: { padding: 0, border: 'none', boxShadow: 'none', backgroundColor: 'transparent' },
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
  // The sorted column keeps its dark, bold title under the pointer; the others turn blue.
  sorted: { fontWeight: tokens.fontWeightSemibold, ':hover': { color: 'inherit' } },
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
  from: { textDecorationLine: 'line-through', color: tokens.colorNeutralForeground2 },
  to: { fontWeight: tokens.fontWeightSemibold },
  strong: { fontWeight: tokens.fontWeightSemibold },
  note: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  hidden: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden' },
  muted: { color: tokens.colorNeutralForeground2 },
  // Fluent's button is 96px wide at least; the mockup's is as wide as its word and its padding.
  action: { minWidth: 'unset', fontWeight: tokens.fontWeightSemibold }
})
