import type { ProfileDocument } from '../../../shared/bridge'
import type { EditorPreview } from '../editor-state'

/** One document's profile as the editor holds it: what was loaded, what is typed, and what an analysis wrote since. */
export interface ProfileDocumentState {
  /** The document as last loaded or saved; undefined until the first load answers. */
  loaded: ProfileDocument | undefined
  /** The text in the editor. */
  text: string
  setText: (text: string) => void
  /** True when the text differs from what was loaded, or an analysis wrote since. */
  dirty: boolean
  /** True right after a save, until the next edit. */
  saved: boolean
  /** True while a save is under way. */
  saving: boolean
  /** The message of the last failed load or save. */
  error: string | undefined
  /** The merge of the user's edits with the analysis' new text, shown until the user keeps it; undefined when no analysis wrote. */
  merge: EditorPreview | undefined
  save: () => void
  /** Puts back the loaded text (or the analysis' new text, when one wrote). */
  revert: () => void
  /** Takes the merge as the text and the analysis' version as the new base. */
  keepBoth: () => void
}
