import type { FluentIcon } from '@fluentui/react-icons'
import type { Screen } from '../hub-state'

/** An entry of the rail. */
export interface ScreenEntry {
  value: Screen
  label: string
  icon: FluentIcon
  /** The component whose screen this is: the entry shows only while it is installed. */
  component?: ComponentWithScreen
}

/** The components that bring a screen of their own. */
export type ComponentWithScreen = 'word' | 'obsidian'
