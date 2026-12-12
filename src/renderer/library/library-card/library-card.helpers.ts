import type { LibraryComponent } from '../../../shared/bridge'
import { NAMES } from './library-card.constants'

/** The card name of a component: the server and the hub by kind, a module by id. */
export function nameOf({ id, kind }: LibraryComponent): { title: string; description?: string } {
  return NAMES[kind === 'module' ? id : kind] ?? { title: id }
}

/** What is installed: the version, a pending request, or nothing. */
export function installedText({ installed, requested }: LibraryComponent): string {
  if (installed) return installed
  return requested ? 'Install requested' : 'Not installed'
}
