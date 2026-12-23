import { makeStyles, tokens } from '@fluentui/react-components'
import type { Channel } from '../../../shared/bridge'
import { WORD_MODULE_ID } from '../../hub-state'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  note: { display: 'flex', flexDirection: 'column' },
  // The latest lines of what the engine did, quiet, one per line.
  history: {
    margin: 0,
    padding: 0,
    listStyle: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground3
  },
  channel: { alignItems: 'center', columnGap: '8px', gridTemplateColumns: 'auto auto' },
  // Install or Uninstall at the right of the foot, whether or not a channel sits at its left.
  action: { marginLeft: 'auto' }
})

/** What each state of a component says on its badge, and the badge's color. */
export const STATES = {
  unfit: { label: 'Not for this computer', color: 'warning' },
  requested: { label: 'Installing', color: 'informative' },
  absent: { label: 'Not installed', color: 'subtle' },
  updating: { label: 'Updating', color: 'informative' },
  ready: { label: 'Restart to update', color: 'brand' },
  behind: { label: 'Update available', color: 'brand' },
  installed: { label: 'Installed', color: 'informative' },
  current: { label: 'Up to date', color: 'success' }
} as const

/** The catalog id of the Obsidian plugin module, whose card lists the user's vaults. */
export const OBSIDIAN_MODULE_ID = 'stylistic-obsidian'

/** What the Obsidian plugin's card says when Obsidian is not on this computer, and what to do about it. */
export const OBSIDIAN_MISSING = {
  status: 'Obsidian is not on this computer',
  hint: 'Install Obsidian and open a vault, then come back here.'
}

/** What a Word module is, on its card. */
export const WORD_PANE = 'The Stylistic pane in Word.'

/** Plain names and one-line descriptions; a module the hub does not know keeps its catalog id and no description. */
export const NAMES: Record<string, { title: string; description: string }> = {
  server: { title: 'Server', description: 'Runs the analysis on this computer.' },
  hub: {
    title: 'Stylistic Hub',
    description: 'This app. It installs the other components and keeps them up to date.'
  },
  [WORD_MODULE_ID]: { title: 'Stylistic for Word', description: WORD_PANE },
  [OBSIDIAN_MODULE_ID]: { title: 'Stylistic for Obsidian', description: 'The Stylistic pane in Obsidian.' }
}

/** The channels a card lists, with their labels. */
export const CHANNELS: { value: Channel; label: string }[] = [
  { value: 'stable', label: 'Stable' },
  { value: 'beta', label: 'Beta' }
]
