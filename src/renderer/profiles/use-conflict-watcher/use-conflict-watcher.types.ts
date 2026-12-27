import type { ProfileDocument } from '../../../shared/bridge'

/** The editor's current document, text, and any newer version offered for merging. */
export interface ProfileSnapshot {
  loaded: ProfileDocument | undefined
  text: string
  newer?: ProfileDocument | undefined
}
