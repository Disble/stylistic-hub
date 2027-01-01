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

/** The problem codes dlexa uses for a normal miss; every other code is a source failure. */
export const DLEXA_NOT_FOUND_PROBLEM_CODES: readonly string[] = ['dpd_not_found', 'article_not_found']

/** Short fixed messages for process failures, so paths, arguments and stderr never reach the model or spans. */
export const DLEXA_START_FAILED_MESSAGE = 'No se pudo iniciar dlexa.'

/** dlexa took longer than its timeout. */
export const DLEXA_TIMEOUT_MESSAGE = 'dlexa tardó demasiado.'

/** dlexa wrote more than its output limit. */
export const DLEXA_TOO_LARGE_MESSAGE = 'La respuesta de dlexa superó el límite de tamaño.'

/** Any other dlexa process failure. */
export const DLEXA_FAILED_MESSAGE = 'dlexa falló.'

/** Codes that mean the dlexa process could not start. */
export const DLEXA_START_FAILURE_CODES: readonly string[] = [
  'ENOENT',
  'EACCES',
  'ENOEXEC',
  'EPERM',
  'ENOTDIR'
]

/** Fixed process messages already sanitized by the runner. */
export const DLEXA_FIXED_FAILURES: readonly string[] = [
  DLEXA_START_FAILED_MESSAGE,
  DLEXA_TIMEOUT_MESSAGE,
  DLEXA_TOO_LARGE_MESSAGE,
  DLEXA_FAILED_MESSAGE
]
