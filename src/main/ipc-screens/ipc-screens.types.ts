import type { HubBridge } from '../../shared/bridge'

/** What the Obsidian vault calls of the screens need from the vault installer: the bridge's own calls. */
export type ObsidianIpcApi = HubBridge['obsidian']
