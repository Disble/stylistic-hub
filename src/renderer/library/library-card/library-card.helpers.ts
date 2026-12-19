import type { LibraryComponent } from '../../../shared/bridge'
import { WORD_MODULE_ID } from '../../hub-state'
import type { ComponentIconKind } from '../../ui/component-icon'
import { NAMES, OBSIDIAN_MODULE_ID, STATES, WORD_PANE } from './library-card.constants'

/**
 * The card name of a component: the server and the hub by kind, a module by id. A Word module the hub has no
 * name for is named by the Word it says it works with; any other unknown module keeps its catalog id.
 */
export function nameOf({ id, kind, worksWith }: LibraryComponent): { title: string; description?: string } {
  const known = NAMES[kind === 'module' ? id : kind]
  if (known) return known
  return worksWith ? { title: `Stylistic for ${worksWith}`, description: WORD_PANE } : { title: id }
}

/** What is installed: the version, a pending request, or nothing. */
export function installedText({ installed, requested }: LibraryComponent): string {
  if (installed) return installed
  return requested ? 'Install requested' : 'Not installed'
}

/** The icon of a card: the server and the hub by kind, a module by the app it lives in, or a module icon. */
export function iconOf({ id, kind, worksWith }: LibraryComponent): ComponentIconKind {
  if (kind !== 'module') return kind
  if (id === OBSIDIAN_MODULE_ID) return 'obsidian'
  return id === WORD_MODULE_ID || worksWith ? 'word' : 'module'
}

/**
 * Where a component stands, for its badge: one that cannot be installed here, requested, absent, the hub's own update
 * on its way or ready, behind the version its channel offers, or up to date (only "installed" before a catalog check
 * says what is offered).
 */
export function stateOf(component: LibraryComponent, catalog: boolean): (typeof STATES)[keyof typeof STATES] {
  const { installed, available, update } = component
  if (component.notForThisWord || component.obsidianMissing) return STATES.unfit
  if (!installed) return component.requested ? STATES.requested : STATES.absent
  if (update?.state === 'downloading') return STATES.updating
  if (update?.state === 'ready') return STATES.ready
  if (update?.state === 'up-to-date') return STATES.current
  if (!catalog) return STATES.installed
  return available && available !== installed ? STATES.behind : STATES.current
}
