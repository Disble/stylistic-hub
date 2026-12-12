import type { DatabaseSync } from 'node:sqlite'
import {
  DEFAULT_GENRE,
  DEFAULT_PROCESSING_CONFIG,
  INITIAL_STYLE_PROFILE,
  type DocumentContext,
  type DocumentGenre,
  type ResolveDocumentInput
} from '../../../profile/document-context'
import type { DocumentRepository, StoredDocument } from '../../../ports/document-repository'
import { SELECT_STORED } from './document-repository.constants'
import { stored } from './document-repository.helpers'
import type { DocumentRow, StoredRow } from './document-repository.types'

/** Document contexts kept in the hub's SQLite database. */
export class SqliteDocumentRepository implements DocumentRepository {
  constructor(private readonly db: DatabaseSync) {}

  /** Creates the document with the defaults, or updates only the fields given, then reads it back. */
  resolve({ documentKey, title, genre, processingConfig }: ResolveDocumentInput): DocumentContext {
    const row = this.db
      .prepare(
        `INSERT INTO document (document_key, title, genre, processing_config, profile_markdown)
         VALUES (:key, :title, coalesce(:genre, :defaultGenre), coalesce(:config, :defaultConfig), :profile)
         ON CONFLICT (document_key) DO UPDATE SET
           title = coalesce(:title, title),
           genre = coalesce(:genre, genre),
           processing_config = coalesce(:config, processing_config)
         RETURNING document_key, coalesce(custom_title, title) AS title, genre, processing_config,
           profile_markdown`
      )
      .get({
        key: documentKey,
        title: title ?? null,
        genre: genre ?? null,
        defaultGenre: DEFAULT_GENRE,
        config: processingConfig ? JSON.stringify(processingConfig) : null,
        defaultConfig: JSON.stringify(DEFAULT_PROCESSING_CONFIG),
        profile: INITIAL_STYLE_PROFILE
      }) as unknown as DocumentRow
    return {
      documentKey: row.document_key,
      title: row.title,
      genre: row.genre as DocumentGenre,
      processingConfig: JSON.parse(row.processing_config) as Record<string, unknown>,
      profileMarkdown: row.profile_markdown
    }
  }

  get(documentKey: string): StoredDocument | undefined {
    const row = this.db.prepare(`${SELECT_STORED} WHERE document_key = ?`).get(documentKey) as
      StoredRow | undefined
    return row && stored(row)
  }

  list(): StoredDocument[] {
    const rows = this.db
      .prepare(`${SELECT_STORED} ORDER BY profile_updated_at IS NULL, profile_updated_at DESC, document_key`)
      .all() as unknown as StoredRow[]
    return rows.map(stored)
  }

  setCustomTitle(documentKey: string, title: string | null): boolean {
    const { changes } = this.db
      .prepare('UPDATE document SET custom_title = ? WHERE document_key = ?')
      .run(title, documentKey)
    return changes > 0
  }

  /** Replaces the style profile and records when; the document must exist. */
  updateStyleProfile(documentKey: string, profileMarkdown: string): void {
    const { changes } = this.db
      .prepare('UPDATE document SET profile_markdown = ?, profile_updated_at = ? WHERE document_key = ?')
      .run(profileMarkdown, new Date().toISOString(), documentKey)
    if (changes === 0) throw new Error(`Document ${documentKey} not found`)
  }
}
