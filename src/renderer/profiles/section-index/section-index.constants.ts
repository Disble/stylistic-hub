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
    color: tokens.colorNeutralForeground2
  },
  item: { justifyContent: 'space-between', width: '100%', fontWeight: tokens.fontWeightRegular },
  nested: { paddingLeft: '22px' },
  tail: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: tokens.fontSizeBase200 },
  hidden: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' },
  dot: { width: '8px', height: '8px', borderRadius: '50%' },
  pi: { backgroundColor: tokens.colorPalettePurpleForeground2 },
  analysis: { backgroundColor: tokens.colorBrandBackground },
  legend: {
    margin: 'auto 0 0',
    padding: '8px 10px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2
  }
})
