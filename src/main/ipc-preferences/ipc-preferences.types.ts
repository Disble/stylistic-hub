import type { HubBridge } from '../../shared/bridge'

/** Where the Settings screen's calls come from: the hub API client (`createDeveloperApi`). */
export type DeveloperSource = HubBridge['developer']

/** Where the start with Windows comes from: the main process's own choice (`createStartAtLogin`). */
export type StartupSource = HubBridge['startup']

/** Where the optional Exa key comes from: main's own store (`createExaKey`), which never returns the key. */
export type ExaKeySource = HubBridge['exaKey']
