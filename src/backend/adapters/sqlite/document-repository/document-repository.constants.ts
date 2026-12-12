/** The columns a stored document is read from; the hub's own title wins over the Word name. */
export const SELECT_STORED = `SELECT document_key, coalesce(custom_title, title) AS title, genre, profile_markdown,
  profile_updated_at FROM document`
