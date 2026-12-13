import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the index. */
export const useStyles = makeStyles({
  root: {
    flex: '0 0 224px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: '16px 10px',
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
    overflowY: 'auto',
    // Below this width the editor needs the room more than a second way to reach a section.
    '@media (max-width: 1023px)': { display: 'none' }
  },
  heading: {
    margin: 0,
    padding: '0 10px 8px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: '#605e5c'
  },
  item: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0,
    boxSizing: 'border-box',
    width: '100%',
    padding: '6px 10px',
    border: '1px solid transparent',
    borderRadius: '4px',
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground2,
    font: 'inherit',
    textAlign: 'left',
    textDecoration: 'none',
    cursor: 'pointer',
    ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '-2px' }
  },
  nested: { paddingLeft: '22px' },
  current: {
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold
  },
  tail: { display: 'flex', alignItems: 'center', gap: '8px' },
  count: { fontSize: tokens.fontSizeBase200, fontWeight: tokens.fontWeightRegular, color: '#605e5c' },
  hidden: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' },
  dot: { width: '8px', height: '8px', borderRadius: '50%' },
  pi: { backgroundColor: '#8764b8' },
  analysis: { backgroundColor: tokens.colorBrandBackground },
  legend: {
    margin: 'auto 0 0',
    padding: '8px 10px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: tokens.fontSizeBase200,
    color: '#605e5c'
  }
})
