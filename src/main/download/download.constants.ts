/** Redirects followed for one file before the download fails. */
export const MAX_REDIRECTS = 5

/** A transfer that receives no byte for this long (milliseconds) fails instead of hanging. */
export const STALL_MS = 60_000

/** Progress is published each time this share of the download arrived, not for every chunk. */
export const PROGRESS_STEP = 0.005
