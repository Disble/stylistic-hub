import { useStyles } from './draft-notes.constants'
import type { DraftNotesProps } from './draft-notes.types'

/** What the composer says about the pictures: that some are being resized, or why one could not be added. */
export function DraftNotes({ preparing, problem }: DraftNotesProps) {
  const styles = useStyles()
  return (
    <>
      {preparing > 0 && (
        <p className={styles.note} role="status">
          Preparing {preparing === 1 ? 'the image' : 'the images'}…
        </p>
      )}
      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}
    </>
  )
}
