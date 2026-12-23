import { makeStyles } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  list: { margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px' }
})

/** The title of the vaults' section. */
export const TITLE = 'Your Obsidian vaults'

/** What a vault row says when adding Stylistic to it failed: the installer's own error is never shown. */
export const ADD_FAILED =
  'Stylistic could not be added to this vault. Its Obsidian settings could not be read.'
