import type { DocumentGenre } from '../../../profile/document-context'

/** A row of the `document` table. */
export interface DocumentRow {
  document_key: string
  title: string | null
  genre: string
  processing_config: string
  profile_markdown: string
}

/** A row read with `SELECT_STORED`. */
export interface StoredRow {
  document_key: string
  title: string | null
  genre: DocumentGenre
  profile_markdown: string
  profile_updated_at: string | null
}
