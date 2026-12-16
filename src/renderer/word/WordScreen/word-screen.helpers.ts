import type { Library } from '../../../shared/bridge'
import { wordModule } from '../../hub-state'

/** Catalog download facts are separate from Word's connection/setup state. */
export function downloadState(library: Library | undefined, moduleId: string) {
  const module = wordModule(library, moduleId)
  return {
    downloaded: Boolean(module?.installed),
    requested: Boolean(module?.requested),
    // Install needs a verified offer, never a guess about what the catalog will contain.
    offer: library?.catalog ? (module?.available ?? null) : null
  }
}
