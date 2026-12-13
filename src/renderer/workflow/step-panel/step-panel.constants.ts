import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the full-height white column of the approved mockup, which scrolls inside itself. */
export const useStyles = makeStyles({
  panel: {
    boxSizing: 'border-box',
    flex: '1 1 320px',
    minWidth: 0,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px',
    backgroundColor: tokens.colorNeutralBackground1,
    borderLeft: `1px solid ${tokens.colorNeutralStroke2}`
  },
  intro: { display: 'flex', flexDirection: 'column', gap: '4px' },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold
  },
  text: { margin: 0, color: tokens.colorNeutralForeground2 }
})
