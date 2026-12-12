import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the header. */
export const useStyles = makeStyles({
  header: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px 12px',
    padding: '14px 24px 14px 28px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  title: {
    margin: '0 8px 0 0',
    flexShrink: 0,
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold
  },
  // The title with the picker, and the actions: on a narrow window the actions move under the picker as one
  // row, right-aligned, instead of wrapping one button at a time.
  headerGroup: { display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 },
  actions: { marginLeft: 'auto', flexShrink: 0 },
  viewToggle: { display: 'flex', flexShrink: 0 },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
    whiteSpace: 'nowrap',
    fontSize: tokens.fontSizeBase200
  },
  unsaved: { color: tokens.colorPaletteDarkOrangeForeground1 },
  savedNote: { color: tokens.colorPaletteGreenForeground1 },
  dot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: tokens.colorPaletteMarigoldBackground3
  }
})
