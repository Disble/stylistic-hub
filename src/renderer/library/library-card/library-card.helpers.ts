import type { LibraryComponent } from '../../../shared/bridge'
import { NAMES, WORD_PANE } from './library-card.constants'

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
