/** Turns the profile current at that moment into a new one, or `undefined` to leave it. */
type ProfileChange = (current: string) => Promise<string | undefined>

/** What became of a profile the user saved. */
export type SaveOutcome = 'saved' | 'conflict' | 'not_found'

/** Read-merge-write of a document's style profile, one at a time per document. */
export interface ProfileUpdater {
  /** Applies `change` to the current profile; true when it changed and was written. */
  update(documentKey: string, change: ProfileChange): Promise<boolean>
  /**
   * Writes a profile the user edited, unless it changed since they loaded it: `expectedUpdatedAt` is
   * the `profileUpdatedAt` they loaded, so an analysis that wrote in between is a `conflict`, not lost.
   */
  save(documentKey: string, profileMarkdown: string, expectedUpdatedAt: string | null): Promise<SaveOutcome>
}
