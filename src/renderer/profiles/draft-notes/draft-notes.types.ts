/** What the notes about the pictures take. */
export interface DraftNotesProps {
  /** How many pictures are still being resized. */
  preparing: number
  /** Why the last attach did not work, in words. */
  problem: string | undefined
}
