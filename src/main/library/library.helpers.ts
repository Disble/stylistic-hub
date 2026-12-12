import type { Channel, LibraryComponent } from '../../shared/bridge'
import { isNewer } from '../updates/channels'
import { HUB_ID } from '../updates/install'

/**
 * Whether the hub's self-update would replace the running `current` hub with `version` on `channel`: a newer one, or
 * an older stable after a switch from a beta (the rule of `hubUpdate` in updates/self-update.ts, which this mirrors).
 */
export function hubReplaces(version: string, current: string, channel: Channel): boolean {
  return (
    isNewer(version, current) || (channel === 'stable' && current.includes('-beta.') && version !== current)
  )
}

/** The card kind of component `id`. */
export function kindOf(id: string): LibraryComponent['kind'] {
  if (id === 'server') return 'server'
  return id === HUB_ID ? 'hub' : 'module'
}
