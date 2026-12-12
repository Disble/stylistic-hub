import type { LibraryComponent } from '../../../shared/bridge'

/** What the Word download action needs: the module, whether the catalog is known and the install state. */
export interface WordDownloadActionProps {
  module: LibraryComponent | undefined
  catalogKnown: boolean
  installing: boolean
  onInstall: () => void
}
