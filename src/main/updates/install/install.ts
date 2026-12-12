// Installs one catalog entry (odd/tasks/update-engine.md S2): component.json and its signature, the binding
// check, the publisher's signature, compatibility, the resumable zip download, its sha256 and size, strict
// extraction into staging, the rename into place, and only then the state switch. The hub's installer (S4) goes
// through the same checks and download into staging, and stops there: electron-updater installs it.
import { basename, join } from 'node:path'
import type { KeyList } from '../../../shared/signing/documents'
import type { EngineContext } from '../catalog'
import type { StagedInstaller } from '../feed'
import { addHistory, componentState, readState, updateState } from '../state'
import { HUB_ID } from './install.constants'
import { downloadArtifact, fetchComponent, prepareStaging, prune, stage } from './install.helpers'
import type { CatalogEntry, InstallOutcome } from './install.types'

/**
 * Downloads and verifies the hub installer of `entry` into `<id>/.staging/<id>-<version>.exe`, signed under
 * `keys` by a key scoped to the hub: the binding check, the signature and the sha256 and size, no extraction and
 * no state change. Returns the verified installer or why not.
 */
export async function stageHubInstaller(
  context: EngineContext,
  entry: CatalogEntry,
  keys: KeyList
): Promise<StagedInstaller | string> {
  const staging = join(context.root, entry.id, '.staging')
  const file = join(staging, `${entry.id}-${entry.version}.exe`)
  await prepareStaging(staging, basename(file))
  const installed = await fetchComponent(context, { ...entry, publisher: HUB_ID }, keys, staging)
  if (typeof installed === 'string') return installed
  const download = await downloadArtifact(context, entry, installed.component, file)
  return download === 'ok' ? { file, component: installed.component } : download
}

/** Downloads, verifies and installs `entry`, signed under `keys`; the current version stays until it succeeds. */
export async function installComponent(
  context: EngineContext,
  entry: CatalogEntry,
  keys: KeyList
): Promise<InstallOutcome> {
  const dir = join(context.root, entry.id)
  const before = componentState(await readState(context.root), entry.id)
  const result =
    before.current === entry.version ? 'already_installed' : await stage(context, entry, keys, dir)
  const time = context.now().toISOString()
  const history = { time, component: entry.id, from: before.current, to: entry.version }
  if (typeof result === 'string') {
    await updateState(context.root, (state) => {
      addHistory(state, { ...history, outcome: 'failed', reason: result })
    })
    return { status: 'failed', reason: result }
  }
  const after = await updateState(context.root, (state) => {
    const component = componentState(state, entry.id)
    if (component.current) component.previous = component.current
    component.current = entry.version
    component.keyId = result.envelope.keyId
    addHistory(state, { ...history, outcome: 'installed', reason: null })
  })
  const { current, previous } = componentState(after, entry.id)
  await prune(dir, [current, previous])
  return { status: 'installed' }
}
