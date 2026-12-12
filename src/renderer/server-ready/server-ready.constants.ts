/** How long a running server that still refuses connections is given before the load is tried again. */
export const RETRY_MS = 2000

/** What the main process says when it cannot reach the local server (see `createProfilesApi`). */
export const UNREACHABLE = /The hub server (?:could not be reached|did not answer in time)/
