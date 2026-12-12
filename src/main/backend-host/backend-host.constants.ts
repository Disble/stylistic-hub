// fallow-ignore-next-line boundary-violation -- build-time bundle path for utilityProcess.fork, not a code import
import backendPath from '../../backend/entry?modulePath'

/** The built-in backend, bundled with the hub: the fallback until M5 downloads the server on first run. */
export const BUILT_IN_ENTRY = backendPath

/** Restart delays after consecutive crashes. */
export const BACKOFF_MS = [1000, 2000, 5000, 10_000, 30_000]

/** Exits of unstable runs in a row that make a crash loop (odd/tasks/update-engine.md S3). */
export const CRASH_LOOP_EXITS = 3
