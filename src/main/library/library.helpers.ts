import type { Channel, LibraryComponent } from '../../shared/bridge'
import { isNewer } from '../updates/channels'
import { HUB_ID } from '../updates/install'
import { misfits, worksWith } from '../word-integration/word-integration.helpers'
import type { WordCandidate } from '../word-integration/word-integration.types'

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

/**
 * What a card says about the Word a module works with, from the module's catalog entry: which Word it works with
 * (`worksWith`) and, when the Word build is known and it does not fit, `notForThisWord`.
 */
export function wordFacts(
  declared: WordCandidate | undefined,
  wordBuild: string | undefined
): Pick<LibraryComponent, 'worksWith' | 'notForThisWord'> {
  if (!declared) return {}
  const works = worksWith(declared)
  return {
    ...(works && { worksWith: works }),
    ...(wordBuild !== undefined && misfits(declared, wordBuild) && { notForThisWord: true as const })
  }
}
