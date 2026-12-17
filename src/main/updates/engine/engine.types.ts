import type { Catalog, KeyList } from '../../../shared/signing/documents'
import type { CatalogCheck } from '../catalog'
import type { StagedInstaller } from '../feed'
import type { CatalogEntry, InstallOutcome } from '../install'
import type { Channel, UpdateState } from '../state'

/** What one full check did: the catalog verdict and each install it attempted. */
export interface CheckReport {
  catalog: 'ok' | string
  installs: { id: string; version: string; outcome: InstallOutcome }[]
  /** The verified catalog, key list and install id when `catalog` is `ok`, for the hub's self-update (S4). */
  verified?: { catalog: Catalog; keys: KeyList; installId: string }
}

/** The engine T3 and T4 drive: catalog check, install, state, and the rollback primitives. */
export interface UpdateEngine {
  checkCatalog(): Promise<CatalogCheck>
  installComponent(entry: CatalogEntry, keys: KeyList): Promise<InstallOutcome>
  /** Downloads and verifies the hub installer of `entry` into staging, without installing it (S4). */
  stageInstaller(entry: CatalogEntry, keys: KeyList): Promise<StagedInstaller | string>
  readState(): Promise<UpdateState>
  markBad(id: string, version: string, reason: string): Promise<void>
  /** Switches `current` to an installed version; `reason` goes into the history line (null when none). */
  setCurrent(id: string, version: string, reason?: string | null): Promise<void>
  /** Sets the channel component `id` follows (`HUB_ID`: the hub's own); the next check applies it. */
  setChannel(id: string, channel: Channel): Promise<void>
  /**
   * Adds a history line when the running hub's `version` is not the last one recorded. The hub's installer runs
   * while the hub is closed, so only the next start knows the update was installed.
   */
  recordHubVersion(version: string): Promise<void>
  /** Records that the user wants module `id`; the next check installs it as it updates installed ones (S2). */
  requestInstall(id: string): Promise<void>
  /** Removes module `id`: its state entry, with a history line, then `<root>/<id>/` (S2). */
  uninstall(id: string): Promise<void>
  /** A catalog check, revocation, then the installs the catalog calls for. */
  runCheck(): Promise<CheckReport>
}
