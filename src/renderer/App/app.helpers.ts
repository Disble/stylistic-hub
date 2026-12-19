import { bundleIcon, type FluentIcon } from '@fluentui/react-icons'
import type { Screen } from '../hub-state'
import type { ScreenEntry } from './app.types'

/** An entry of the rail: the screen it opens, its label, and its icon, filled while selected. */
export function screenEntry(
  value: Screen,
  label: string,
  filled: FluentIcon,
  regular: FluentIcon
): ScreenEntry {
  return { value, label, icon: bundleIcon(filled, regular) }
}
