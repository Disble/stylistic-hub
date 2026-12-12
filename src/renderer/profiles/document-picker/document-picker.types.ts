import type { ProfileDocument } from '../../../shared/bridge'

/** What the document picker takes. */
export interface DocumentPickerProps {
  documents: ProfileDocument[]
  selectedId: string
  onSelect: (id: string) => void
  /** Sets the title of a document; null clears it. */
  onRename: (id: string, title: string | null) => Promise<void>
}
