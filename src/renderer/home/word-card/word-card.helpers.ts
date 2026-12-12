import type { LibraryComponent } from '../../../shared/bridge'

/** The Download detail of the Word card: what the last catalog check offers, if anything is known. */
export function downloadLabel(module: LibraryComponent | undefined, catalogKnown: boolean): string {
  if (!catalogKnown) return '—'
  if (module?.installed) return module.installed
  if (module?.requested) return 'Install requested'
  return module?.available ?? 'Not offered'
}
