import type { ObsidianVault } from '../../../../shared/bridge'

/** One vault, whether the user has just added Stylistic to it, and what the row can do. */
export interface VaultRowProps {
  vault: ObsidianVault
  /** Stylistic was added to this vault during this visit to the screen. */
  justAdded: boolean
  /** Why the last action on this vault failed, in words for the user. */
  failure?: string | undefined
  onAdd: () => void
  onRemove: () => void
}
