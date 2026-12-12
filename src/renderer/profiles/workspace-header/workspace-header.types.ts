import type { DocumentPickerProps } from '../document-picker'

/** What the workspace header takes. */
export interface WorkspaceHeaderProps {
  picker: DocumentPickerProps
  mode: 'live' | 'source'
  onModeChange: (mode: 'live' | 'source') => void
  status: {
    /** Unsaved edits, or an analysis' text not yet kept. */
    dirty: boolean
    /** Just saved, until the next edit. */
    saved: boolean
    saving: boolean
    /** An analysis' merge awaits Keep both, so saving would be refused. */
    merging: boolean
  }
  onRevert: () => void
  onSave: () => void
}
