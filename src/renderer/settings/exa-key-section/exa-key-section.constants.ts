import { makeStyles, tokens } from '@fluentui/react-components'

/** The section's title. */
export const TITLE = 'Web search'

/** Under the title: when Exa runs, what it receives and what an own key changes. */
export const CAPTION =
  'Web searches run only when you allow them for a question, and Exa receives the search text. A key of your own is optional and only lifts the free limit; without one, searches keep working.'

/** The secret field's name. */
export const FIELD_LABEL = 'Exa API key'

/** What the buttons say. */
export const BUTTONS = {
  save: 'Save key',
  replace: 'Replace',
  remove: 'Remove',
  cancel: 'Cancel'
} as const

/** The states beside the fields. */
export const STATUS = {
  saved: 'Key saved',
  none: 'No key saved',
  saving: 'Saving…',
  removing: 'Removing…'
} as const

/** Griffel classes: the card aligns with the neighboring Settings surfaces. */
export const useStyles = makeStyles({
  card: { gap: '12px', padding: '16px 20px' },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px 16px'
  },
  form: { display: 'flex', flexDirection: 'column', gap: '12px' },
  field: { maxWidth: '420px' },
  actions: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' },
  muted: { color: tokens.colorNeutralForeground2 }
})
