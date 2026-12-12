import { randomUUID } from 'node:crypto'
import { componentSchema, type KeyList } from '../../../shared/signing/documents'
import type { EngineContext } from '../catalog'
import { channelOf, newestInstallable, replaces } from '../channels'
import { HUB_ID, readInstalled, type CatalogEntry } from '../install'
import { addHistory, readState, updateState, type UpdateState } from '../state'

/** Disables every installed version whose signing key the verified key list no longer names. */
export async function revoke(context: EngineContext, keys: KeyList): Promise<void> {
  const listed = new Set<string | null>(keys.keys.map((key) => key.id))
  const state = await readState(context.root)
  const revokedPrevious = new Set<string>()
  for (const [id, { previous }] of Object.entries(state.components)) {
    if (previous && !listed.has((await readInstalled(context.root, id, previous)).envelope.keyId)) {
      revokedPrevious.add(id)
    }
  }
  await updateState(context.root, (next) => {
    for (const [id, component] of Object.entries(next.components)) {
      if (revokedPrevious.has(id)) component.previous = null
      if (!component.current || listed.has(component.keyId)) continue
      addHistory(next, {
        time: context.now().toISOString(),
        component: id,
        from: component.current,
        to: null,
        outcome: 'disabled',
        reason: 'revoked_key'
      })
      component.current = null
      component.keyId = null
    }
  })
}

/**
 * What the engine installs now, one entry per component: the newest offered on the component's channel and never
 * marked bad (odd/tasks/catalog-auto-update.md S2), for the server or an installed component, when it `replaces`
 * the current version.
 */
export function wanted(
  state: UpdateState,
  entries: readonly CatalogEntry[],
  installId: string
): CatalogEntry[] {
  return [...new Set(entries.map((entry) => entry.id))].flatMap((id) => {
    const installed = state.components[id]
    const channel = channelOf(state, id)
    const entry = newestInstallable(entries, id, installed?.bad ?? [], channel, installId)
    if (!entry || (entry.kind !== 'server' && !installed)) return []
    return replaces(entry.version, installed?.current, channel) ? [entry] : []
  })
}

/** `id` when it is a component id other than the server's and the hub's; throws otherwise. */
export function moduleId(id: string): string {
  const module = componentSchema.shape.id.parse(id)
  if (module === 'server' || module === HUB_ID) throw new Error(`${module} is not a module`)
  return module
}

/** This install's id, created at the first check that needs it and kept from then on (S3). */
export async function installIdOf(root: string): Promise<string> {
  let installId = ''
  await updateState(root, (state) => {
    state.installId ??= randomUUID()
    installId = state.installId
  })
  return installId
}
