import workerPath from './worker?modulePath'

/** The voice worker, bundled beside the main process; `utilityProcess.fork` runs it. */
export const VOICE_WORKER_ENTRY = workerPath
