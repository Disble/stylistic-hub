import type { useDeveloperSwitches } from '../settings/use-developer-switches'
import type { FluentIcon } from '@fluentui/react-icons'
import type { DeveloperSwitches } from '../../shared/bridge'
import type { Screen } from '../hub-state'

/** An entry of the rail. */
export interface ScreenEntry {
  value: Screen
  label: string
  icon: FluentIcon
  /** The component whose screen this is: the entry shows only while it is installed. */
  component?: ComponentWithScreen
  /** The developer switch that puts this entry in the navigation: it shows only while that switch is on. */
  switch?: keyof DeveloperSwitches
}

/** The components that bring a screen of their own. */
export type ComponentWithScreen = 'word' | 'obsidian'

/** What the screen under the rail needs: which one is selected, the developer switches and how to go to another. */
export interface ActiveScreenProps {
  screen: Screen
  developer: ReturnType<typeof useDeveloperSwitches>
  onOpen: (screen: Screen) => void
  /** The experiment the Datasets screen just started, whose page the Experiments screen opens. */
  experimentToOpen?: string | undefined
  /** The hub opened an experiment from a suggestion: the Experiments screen opens at its page. */
  onOpenExperiment: (experimentId: string) => void
}
