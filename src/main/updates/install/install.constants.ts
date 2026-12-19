import { SERVER_API } from '../../../shared/hub-origin'

/** The hub's component id, and the only key scope its installer is accepted from. */
export const HUB_ID = 'stylistic-hub'

/** The fields a signed component.json must share with the catalog entry that points at it. */
export const BOUND_FIELDS = ['id', 'kind', 'version', 'channel', 'sha256'] as const

/** The APIs the built-in backend serves, when no server is installed: the list a released server declares. */
export const BUILT_IN_API = SERVER_API

/** How a schema-guard refusal ends, so the Server screen can tell it from other failed installs. */
export const SCHEMA_HOLD = ' reads this database'
