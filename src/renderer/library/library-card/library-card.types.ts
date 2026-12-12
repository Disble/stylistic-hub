import type { LibraryComponent } from '../../../shared/bridge'

/** One component to show, whether a catalog check succeeded, and the runner of its actions. */
export interface LibraryCardProps {
  component: LibraryComponent
  catalog: boolean
  run: (action: () => Promise<void>) => void
}
