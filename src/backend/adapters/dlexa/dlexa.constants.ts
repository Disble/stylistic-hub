/** How long one dlexa command may run before it is stopped, in milliseconds. */
export const DLEXA_TIMEOUT_MS = 20_000

/** Most output one dlexa command may write to stdout, in bytes; the entry of «tilde» alone takes almost 4 MB. */
export const DLEXA_MAX_OUTPUT_BYTES = 16_000_000

/** The flag that selects dlexa's structured output. */
export const DLEXA_FORMAT_FLAG = '--format'

/** The JSON format of dlexa commands. */
export const DLEXA_FORMAT_JSON = 'json'

/** The dlexa command that discovers candidates. */
export const DLEXA_SEARCH_COMMAND = 'search'

/** The dlexa command that opens one DPD entry. */
export const DLEXA_ENTRY_COMMAND = 'dpd'
