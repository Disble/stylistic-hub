/** The loopback port the LanguageTool server listens on; fixed, beside the backend's 41730 (HUB_PORT). */
export const LANGUAGETOOL_PORT = 41731

/** The address the backend reaches it at; the server binds loopback only because `--public` is never passed. */
export const LANGUAGETOOL_URL = `http://127.0.0.1:${LANGUAGETOOL_PORT}`

/** With no `want` for this long, the server is stopped (10 minutes). */
export const LANGUAGETOOL_IDLE_MS = 10 * 60_000

/** Restart delays when the server exits unexpectedly (a taken port, a crash). */
export const BACKOFF_MS = [5_000, 30_000, 120_000]

/** The server's heap; the Spanish rules need little. */
export const HEAP_ARGUMENT = '-Xmx512m'
