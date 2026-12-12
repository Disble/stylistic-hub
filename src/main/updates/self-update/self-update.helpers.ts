import { channelOf, isNewer, newestOffered } from '../channels'
import type { CheckReport } from '../engine'
import { HUB_ID, type CatalogEntry } from '../install'
import type { UpdateState } from '../state'

/**
 * The newest hub entry offered on the hub's channel and whether serving it is a downgrade, or why there is none.
 * A downgrade only after the user switched a beta hub to stable (odd/tasks/channels.md S2): beta also offers
 * stable, so a switch to beta never goes back (odd/tasks/catalog-auto-update.md S2).
 */
export function hubUpdate(
  { catalog, installId }: NonNullable<CheckReport['verified']>,
  state: UpdateState,
  currentVersion: string
): { entry: CatalogEntry; allowDowngrade: boolean } | { status: 'skipped'; reason: string } {
  const channel = channelOf(state, HUB_ID)
  const hubs = catalog.components.filter((item) => item.id === HUB_ID && item.kind === 'hub')
  const entry = newestOffered(hubs, channel, installId)
  if (!entry) return { status: 'skipped', reason: 'no_hub_entry' }
  if (isNewer(entry.version, currentVersion)) return { entry, allowDowngrade: false }
  const switched = state.hub !== undefined && channel === 'stable' && currentVersion.includes('-beta.')
  if (!switched || entry.version === currentVersion) return { status: 'skipped', reason: 'not_newer' }
  return { entry, allowDowngrade: true }
}
