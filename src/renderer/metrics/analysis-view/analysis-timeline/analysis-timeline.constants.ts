import { makeStyles, tokens } from '@fluentui/react-components'

/** What the legend names, with the color each kind of step has on the timeline. */
export const LEGEND = [
  { text: 'Model call', color: '#257de0' },
  { text: 'On this computer', color: '#8a8886' }
] as const

/** The color of the thin bar of a group: the analysis or one of its parts. */
export const GROUP_COLOR = '#c8c6c4'

/** How far each level of a row is indented, in pixels. */
export const INDENT = 14

/** Griffel classes: the card of the mockup, its scale, its rows and bars. */
export const useStyles = makeStyles({
  section: { flex: '3 1 540px', minWidth: 0, display: 'flex', flexDirection: 'column', rowGap: '12px' },
  top: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: '8px'
  },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold
  },
  hint: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  legend: {
    display: 'flex',
    columnGap: '16px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  legendItem: { display: 'flex', alignItems: 'center', columnGap: '6px' },
  swatch: { width: '10px', height: '10px', borderRadius: '2px' },
  card: {
    padding: '4px 12px 8px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2,
    overflowX: 'auto'
  },
  grid: { minWidth: '560px', display: 'flex', flexDirection: 'column' },
  head: {
    display: 'flex',
    alignItems: 'center',
    columnGap: '12px',
    padding: '8px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  scale: { flex: '1 1 0', display: 'flex', justifyContent: 'space-between' },
  row: {
    display: 'flex',
    alignItems: 'center',
    columnGap: '12px',
    boxSizing: 'border-box',
    minHeight: '36px',
    padding: '4px 8px',
    border: 0,
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: 'inherit',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    textAlign: 'left',
    cursor: 'pointer',
    fontVariantNumeric: 'tabular-nums',
    ':hover': { backgroundColor: tokens.colorNeutralBackground2 }
  },
  rowOn: {
    backgroundColor: tokens.colorBrandBackground2,
    ':hover': { backgroundColor: tokens.colorBrandBackground2 }
  },
  group: { fontWeight: tokens.fontWeightSemibold },
  name: {
    flex: '0 0 170px',
    boxSizing: 'border-box',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  track: {
    flex: '1 1 0',
    position: 'relative',
    height: '12px',
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: '2px'
  },
  bar: { position: 'absolute', top: 0, height: '12px', minWidth: '3px', borderRadius: '2px' },
  tokens: { flex: '0 0 52px', textAlign: 'right', color: tokens.colorNeutralForeground2 },
  cost: { flex: '0 0 44px', textAlign: 'right', color: tokens.colorNeutralForeground2 },
  time: { flex: '0 0 76px', textAlign: 'right' }
})
