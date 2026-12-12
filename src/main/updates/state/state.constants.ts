/** How many history entries `state.json` keeps; older ones are dropped first. */
export const HISTORY_LIMIT = 200

/** The tail of each root's chain of pending `updateState` calls. */
export const pending = new Map<string, Promise<unknown>>()
