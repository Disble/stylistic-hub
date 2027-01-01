/** A host a download may be redirected to, as an origin and the path prefix the file lives under. */
export interface AllowedRedirect {
  origin: string
  pathPrefix: string
}

/** What `downloadFile` takes. */
export interface DownloadFileOptions {
  /** The pinned source of the file. */
  url: string
  /** The only places a redirect from `url` may lead; any other is refused. */
  redirects: AllowedRedirect[]
  /** Names the file in error messages. */
  name: string
  /** The size the file must have. */
  size: number
  /** The sha256 the file must have, in lowercase hex. */
  sha256: string
  /** Where the file is written. */
  target: string
  fetch: typeof globalThis.fetch
  signal: AbortSignal
  /** How long the transfer may go without a byte before it fails; `STALL_MS` when omitted. */
  stallMs?: number | undefined
  /** Called with the size of each chunk written. */
  onBytes: (bytes: number) => void
}

/** The status shapes the download lifecycle manages; each feature adds its own fields where it differs. */
export type DownloadLifecycleStatus =
  | { state: 'absent' }
  | { state: 'downloading'; receivedBytes: number; totalBytes: number }
  | { state: 'ready' }
  | { state: 'failed'; reason: string }

/** What the feature's own download and install work receives from the shared lifecycle. */
interface DownloadRunContext {
  signal: AbortSignal
  /** Publishes the starting status, once the feature prepared its folders. */
  begin: () => void
  /** Advances the received bytes, publishing progress every `PROGRESS_STEP` of the total. */
  onBytes: (bytes: number) => void
}

/** What `createDownloadLifecycle` takes. */
export interface DownloadLifecycleOptions<TStatus extends DownloadLifecycleStatus> {
  /** The pinned size of everything the download writes. */
  totalBytes: number
  /** Reads where the download already stands on disk. */
  probe: () => Promise<TStatus>
  ready: () => TStatus
  absent: () => TStatus
  failed: (reason: string) => TStatus
  /** The feature's own staging, downloading, verification and install work. */
  install: (context: DownloadRunContext) => Promise<void>
  /** Removes what a failed or cancelled attempt wrote, before the outcome is published. */
  cleanup: () => Promise<void>
}
