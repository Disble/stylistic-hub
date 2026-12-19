import { makeStyles, tokens } from '@fluentui/react-components'
import type { Channel } from '../../../shared/bridge'
import { WORD_MODULE_ID } from '../../hub-state'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  cardTitle: { margin: 0, fontSize: tokens.fontSizeBase300, fontWeight: tokens.fontWeightSemibold },
  status: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2 },
  history: {
    margin: 0,
    paddingLeft: '16px',
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2
  }
})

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
