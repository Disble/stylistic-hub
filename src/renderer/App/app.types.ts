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
