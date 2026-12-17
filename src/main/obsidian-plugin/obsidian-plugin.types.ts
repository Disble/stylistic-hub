import type { ObsidianVault } from '../../shared/bridge'

export type { ObsidianVault }

/** What an update or an uninstall did to each vault the module was installed in. */
export interface VaultsResult {
  /** The vaults whose plugin folder was brought up to date, or cleaned. */
  updated: string[]
  /** The vaults left alone: they no longer exist (or no longer hold `.obsidian`), or could not be written (logged). */
  skipped: string[]
}

/** The installed `obsidian-plugin` module a vault gets: its folder, holding the verified files. */
export interface InstalledPlugin {
  dir: string
  version: string
}

/** What the vault installer needs from the hub. */
export interface ObsidianPluginOptions {
  /** The hub's own record of the vaults each module is installed in: `{ "<id>": ["<vault path>", ...] }`. */
  recordFile: string
  /** The hub token; only the module's token derived from it is ever written to a vault. */
  token: string
  /** The vaults of Obsidian's own list that exist (`readVaultList`). */
  vaultList: () => Promise<string[]>
  /** The current installed version of module `id`; undefined when it is not installed as an Obsidian plugin. */
  current: (id: string) => InstalledPlugin | undefined
  log: (message: string) => void
}
