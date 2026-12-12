import type { DiffMark } from '../profile-diff'

/** Read-only text the editor shows instead of the user's own while a proposal or a merge awaits an answer. */
export interface EditorPreview {
  text: string
  /** Words to strike through or highlight. */
  marks: DiffMark[]
  /** Zero-based lines that carry the tag. */
  lines: number[]
  /** The tag's text. */
  tag: string
  /** Who made the changes: Pi, or an analysis. */
  tone: 'pi' | 'analysis'
}
