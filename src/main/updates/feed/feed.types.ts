import type { Component } from '../../../shared/signing/documents'

/** An installer the engine downloaded and verified: the file and the signed component.json that pins it. */
export interface StagedInstaller {
  file: string
  component: Component
}

/** A running feed: the base URL to give electron-updater, and how to stop it. */
export interface Feed {
  /** `http://127.0.0.1:<port>/`. */
  url: string
  close(): Promise<void>
}
