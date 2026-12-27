import type { VoiceStatus } from '../../../shared/bridge'

/** One file of the pinned model: its size and sha256 are checked before the model counts as installed. */
export interface ModelFile {
  /** What the recognizer uses the file for; only the engine adapter gives it a meaning. */
  role: string
  name: string
  size: number
  sha256: string
}

/** A host a download may be redirected to, as an origin and the path prefix the file lives under. */
interface AllowedRedirect {
  origin: string
  pathPrefix: string
}

/** The model the hub downloads: where each file comes from and what it must be. */
export interface ModelManifest {
  /** Names the folder the model is installed into. */
  id: string
  /** The pinned source, a revision of a repository; each file is `baseUrl/name`. */
  baseUrl: string
  files: ModelFile[]
  redirects: AllowedRedirect[]
  /** Ids of models earlier hubs installed, deleted once this one has transcribed. */
  retired: string[]
}

/** The files the recognizer is built from, as absolute paths. */
export type ModelFiles = Readonly<Record<string, string>>

/** What the model manager takes. */
export interface VoiceModelOptions {
  /** The folder every model lives in; the model installs into `root/<manifest.id>`. */
  root: string
  manifest: ModelManifest
  fetch: typeof fetch
}

/** The speech model on this computer: its status, its one-time download and where its files are. */
export interface VoiceModel {
  status(): Promise<VoiceStatus>
  /** Downloads and verifies the model; resolves with where it ended and never rejects. */
  download(): Promise<VoiceStatus>
  /** Deletes the models the manifest retired; nothing else in the folder is touched. */
  removeRetired(): Promise<void>
  /** Stops a running download and removes what it wrote; does nothing when none runs. */
  cancel(): Promise<void>
  /** Subscribes to status changes; returns the unsubscribe function. */
  onStatus(listener: (status: VoiceStatus) => void): () => void
  /** The installed files, or undefined while the model is not ready. */
  files(): Promise<ModelFiles | undefined>
}
