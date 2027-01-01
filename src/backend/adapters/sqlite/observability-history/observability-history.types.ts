/** A row of the hub database's `suggestion` table, as read for the history. */
export interface SuggestionRow {
  id: string
  analysis_id: string
  chunk_id: string
  part: number
  position: number
  body: string
}

/** A row of the hub database's `feedback` table, as read for the history. */
export interface DecisionRow {
  id: string
  suggestion_id: string
  action: string
  comment: string | null
  proposal_text: string | null
  proposal_origin: 'alternative' | 'author' | null
  consulted: number | null
  created_at: string
}
