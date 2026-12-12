import type { ProfileDocument } from '../../../shared/bridge'

/** What the editor holds right now: the loaded document and the text in the editor. */
export interface ProfileSnapshot {
  loaded: ProfileDocument | undefined
  text: string
}
