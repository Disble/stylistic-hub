// Where the hub serves the API and the add-ins (odd/tasks/hub-port.md). Fixed, because Word registers the
// manifest with these URLs; kept off the ports development servers default to (3000, 5173, 8080, …) and below
// Windows' ephemeral range (49152+), where Hyper-V and WSL reserve blocks.

/** Port the task pane and the API share; fixed by the add-in manifest. */
export const HUB_PORT = 41730

/**
 * Port of the hub's local plain-HTTP access, for modules that are not Word (an Obsidian plugin). Not 41731,
 * which LanguageTool's server holds (src/main/languagetool-host).
 */
const LOCAL_PORT = 41732

/** The trusted access: HTTPS with the hub's own certificate, where Word's add-ins and the hub itself call. */
export const HUB_ACCESS = { scheme: 'https', port: HUB_PORT, trusted: true } as const

/** The local access: plain HTTP on loopback, for plugin modules only; nothing on it is trusted. */
export const LOCAL_ACCESS = { scheme: 'http', port: LOCAL_PORT, trusted: false } as const

/** The origin Word loads every add-in from. */
export const HUB_ORIGIN = `https://localhost:${HUB_PORT}`

/** The origin the hub served from before 41730; modules published then still name it. */
const FORMER_HUB_ORIGIN = 'https://localhost:3000'

/** The former origin as a whole origin: not a longer port (`:30001`) or a host that starts with it. */
export const FORMER_ORIGIN_URL = new RegExp(`${FORMER_HUB_ORIGIN.replaceAll('.', '\\.')}(?![\\w.:-])`, 'g')

/**
 * The APIs this server provides, which a module names in `requires.api`: `v1` is `/api/v1` over HTTPS, and
 * `local-v1` the same API over the local access, which a server before it does not serve.
 */
export const SERVER_API = ['v1', 'local-v1']
