import { z } from 'zod'
import { WEB_QUERY_MAX_LENGTH } from './sources.constants'

/** What the model supplies to either specialist tool: one trimmed, non-empty query. */
export const researchQuerySchema = z.object({ query: z.string().trim().min(1) })

/** What the model supplies to the web tool: a short, general query, never a passage of the author's text. */
export const webResearchQuerySchema = z.object({
  query: z.string().trim().min(1).max(WEB_QUERY_MAX_LENGTH)
})
