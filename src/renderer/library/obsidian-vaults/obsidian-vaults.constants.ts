import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    paddingTop: '14px',
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`
  },
  heading: { display: 'flex', flexDirection: 'column' },
  title: { margin: 0, fontSize: tokens.fontSizeBase300, fontWeight: tokens.fontWeightSemibold },
  line: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2 },
  list: { margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px' }
})

/** What a vault row says when adding Stylistic to it failed: the installer's own error is never shown. */
export const ADD_FAILED =
  'Stylistic could not be added to this vault. Its Obsidian settings could not be read.'
