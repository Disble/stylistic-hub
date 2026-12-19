import type { FluentIcon } from '@fluentui/react-icons'
import type { Screen } from '../hub-state'

/** An entry of the rail. */
export interface ScreenEntry {
  value: Screen
  label: string
  icon: FluentIcon
}
