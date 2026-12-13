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
