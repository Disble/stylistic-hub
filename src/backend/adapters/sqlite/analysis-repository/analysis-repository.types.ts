import type { AnalysisStatus, ChunkStatus, ProfileStatus } from '../../../analysis/analysis'

/** A row of the `analysis` table. */
export interface AnalysisRow {
  id: string
  document_key: string
  status: AnalysisStatus
  profile_status: ProfileStatus
  run_id: string | null
  created_at: string
  finished_at: string | null
}

/** A row of the `analysis_chunk` table. */
export interface ChunkRow {
  chunk_id: string
  status: ChunkStatus
  dropped: number
  error: string | null
}

/** A row of the `suggestion` table. */
export interface SuggestionRow {
  id: string
  chunk_id: string
  body: string
}
