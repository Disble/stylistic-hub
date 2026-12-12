import type { DOCUMENT_GENRES } from './document-context.constants'

/** One of the genres. */
export type DocumentGenre = (typeof DOCUMENT_GENRES)[number]

/** What the workflows know about one Word document. There are no users: one hub per Windows user. */
export interface DocumentContext {
  /** Key the add-in stores inside the Word document. */
  documentKey: string
  title: string | null
  genre: DocumentGenre
  processingConfig: Record<string, unknown>
  /** The document's living style profile, in Markdown. */
  profileMarkdown: string
}

/** Identifies a document and optionally updates what the add-in knows about it. */
export interface ResolveDocumentInput {
  documentKey: string
  title?: string
  genre?: DocumentGenre
  processingConfig?: Record<string, unknown>
}
