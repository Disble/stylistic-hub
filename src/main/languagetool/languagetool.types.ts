import type { AllowedRedirect } from '../download'

/** Where the Java runtime and LanguageTool are on this computer, or what stands in the way. */
export type LanguageToolStatus =
  | { state: 'absent' }
  | { state: 'downloading'; receivedBytes: number; totalBytes: number }
  | { state: 'ready' }
  | { state: 'failed'; reason: string }

/** One pinned zip: its source, what it must be, and what of it is unpacked. */
export interface LanguageToolArchive {
  url: string
  size: number
  sha256: string
  /** The one folder every entry of the zip lives under; its content becomes the install folder. */
  topFolder: string
  /** The cap on the unpacked bytes that are kept. */
  maxUncompressedSize: number
  /** The only places a redirect from `url` may lead. */
  redirects: AllowedRedirect[]
  /** Unpack the Spanish build only (see `isSpanishEntry`); every entry when omitted. */
  spanishOnly?: boolean
}

/** What the hub downloads to run LanguageTool: a Java runtime and LanguageTool itself. */
export interface LanguageToolManifest {
  /** Names the folder the pair is installed into; it changes with either pinned version. */
  id: string
  jre: LanguageToolArchive
  languageTool: LanguageToolArchive
}

/** What the manager takes. */
export interface LanguageToolOptions {
  /** The folder every install lives in; this one installs into `root/<manifest.id>`. */
  root: string
  manifest: LanguageToolManifest
  fetch: typeof fetch
  /** How long a transfer may go without a byte before it fails; the downloader's default when omitted. */
  stallMs?: number | undefined
}

/** The installed files, as absolute paths. */
export interface LanguageToolPaths {
  /** The Java launcher of the bundled runtime. */
  java: string
  /** The LanguageTool folder, holding `languagetool-server.jar` and `libs/`. */
  languageTool: string
}

/** LanguageTool and its Java runtime on this computer: their status, their one-time download and where they are. */
export interface LanguageTool {
  status(): Promise<LanguageToolStatus>
  /** Downloads, verifies and unpacks both when they are not ready; resolves with where it ended and never rejects. */
  ensure(): Promise<LanguageToolStatus>
  /** Stops a running download and removes what it wrote; does nothing when none runs. */
  cancel(): Promise<void>
  /** Subscribes to status changes; returns the unsubscribe function. */
  onStatus(listener: (status: LanguageToolStatus) => void): () => void
  /** The installed paths, or undefined while they are not ready. */
  paths(): Promise<LanguageToolPaths | undefined>
}
