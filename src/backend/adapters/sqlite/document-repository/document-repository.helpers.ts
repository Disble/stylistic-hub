import type { StoredDocument } from '../../../ports/document-repository'
import type { StoredRow } from './document-repository.types'

/** A stored row in the port's shape. */
export function stored(row: StoredRow): StoredDocument {
  return {
    documentKey: row.document_key,
    title: row.title,
    genre: row.genre,
    profileMarkdown: row.profile_markdown,
    profileUpdatedAt: row.profile_updated_at
  }
}
