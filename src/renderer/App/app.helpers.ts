import { bundleIcon, type FluentIcon } from '@fluentui/react-icons'
import type { Library } from '../../shared/bridge'
import { OBSIDIAN_MODULE_ID } from '../library/library-card/library-card.constants'
import { type Screen, WORD_MODULE_ID } from '../hub-state'
import type { ComponentWithScreen, ScreenEntry } from './app.types'

/** An entry of the rail: the screen it opens, its label, and its icon, filled while selected. */
export function screenEntry(
  value: Screen,
  label: string,
  filled: FluentIcon,
  regular: FluentIcon
): ScreenEntry {
  return { value, label, icon: bundleIcon(filled, regular) }
}

/**
 * Whether `component` is on this computer, installed or on its way, so its screen shows: Word for any Word module
 * (the one for this Word or another), Obsidian for its plugin.
 */
export function installed(library: Library | undefined, component: ComponentWithScreen): boolean {
  return (library?.components ?? []).some(
    (entry) =>
      (entry.installed !== null || entry.requested) &&
      (component === 'obsidian'
        ? entry.id === OBSIDIAN_MODULE_ID
        : entry.id === WORD_MODULE_ID || entry.worksWith !== undefined)
  )
}
