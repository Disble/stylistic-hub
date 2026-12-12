import type { ProfileDocument } from '../../../shared/bridge'

/** What the workspace of one document takes. */
export interface ProfileWorkspaceProps {
  /** Every document, for the picker. */
  documents: ProfileDocument[]
  /** The document whose profile is open. */
  documentId: string
  /** A failure the screen met outside the workspace, such as a rename the API refused. */
  error?: string | undefined
  onSelect: (id: string) => void
  onRename: (id: string, title: string | null) => Promise<void>
  /** Called with the document a save wrote, so the picker shows its new update time. */
  onStored: (document: ProfileDocument) => void
}
