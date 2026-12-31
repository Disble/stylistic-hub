import type { DatabaseSync } from 'node:sqlite'
import type { RecorderHistory } from '../../../ports/recorder'
import type { DecisionRow, SuggestionRow } from './observability-history.types'

/**
 * What the hub database holds from before the record of the backend's work existed: its suggestions, whose
 * case and origin were never stored, and the author's decisions on them. Read once, to start that record.
 */
export function readHistory(db: DatabaseSync): RecorderHistory {
  const suggestions = db
    .prepare('SELECT id, analysis_id, chunk_id, part, position, body FROM suggestion ORDER BY rowid')
    .all() as unknown as SuggestionRow[]
  const decisions = db
    .prepare(
      'SELECT id, suggestion_id, action, comment, proposal_text, proposal_origin, consulted, created_at FROM feedback ORDER BY rowid'
    )
    .all() as unknown as DecisionRow[]
  return {
    suggestions: suggestions.map((row) => {
      const { category, severity } = JSON.parse(row.body) as { category: string; severity: string }
      return {
        id: row.id,
        analysisId: row.analysis_id,
        chunkId: row.chunk_id,
        part: row.part,
        position: row.position,
        category,
        severity,
        case: null,
        origin: null,
        body: row.body
      }
    }),
    decisions: decisions.map((row) => ({
      id: row.id,
      suggestionId: row.suggestion_id,
      action: row.action,
      hasComment: Boolean(row.comment),
      ...(row.proposal_text === null || row.proposal_origin === null
        ? {}
        : { proposal: { text: row.proposal_text, origin: row.proposal_origin } }),
      ...(row.consulted === null ? {} : { consulted: true as const }),
      createdAt: row.created_at
    }))
  }
}
