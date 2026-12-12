import type { DocumentContext, DocumentGenre, ResolveDocumentInput } from '../../profile/document-context'

/** A document as the API shows it. */
export interface StoredDocument {
  documentKey: string
  /** The title set in the hub, else the Word name the add-in sent, else null. */
  title: string | null
  genre: DocumentGenre
  profileMarkdown: string
  /** When the profile last changed; null while it is the initial template. */
  profileUpdatedAt: string | null
}

/** Where document contexts and their style profiles are kept. */
export interface DocumentRepository {
  /** Returns the document's context, creating it with the defaults the first time it is seen. */
  resolve(input: ResolveDocumentInput): DocumentContext
  /** The document, or nothing before its first analysis. */
  get(documentKey: string): StoredDocument | undefined
  /** Every document, the most recently changed profile first. */
  list(): StoredDocument[]
  /** Sets the title shown in the hub over the Word name, or clears it with null; false if the document is missing. */
  setCustomTitle(documentKey: string, title: string | null): boolean
  /** Replaces the style profile of a document that was already resolved. */
  updateStyleProfile(documentKey: string, profileMarkdown: string): void
}
