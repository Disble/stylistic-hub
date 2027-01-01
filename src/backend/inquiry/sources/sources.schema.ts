import { z } from 'zod'
import { SPECIALIST_SECTIONS } from '../../ports/research'
import { RAE_QUERY_MAX_LENGTH, WEB_QUERY_MAX_LENGTH } from './sources.constants'

/** What the model supplies to either specialist tool: one trimmed, non-empty RAE query. */
export const researchQuerySchema = z.object({
  query: z.string().trim().min(1).max(RAE_QUERY_MAX_LENGTH)
})

/** What the model supplies to the read-entry tool: the query and an optional RAE section. */
export const researchEntrySchema = researchQuerySchema.extend({
  section: z.enum(SPECIALIST_SECTIONS).optional()
})

/** What the model supplies to the web tool: a short, general query, never a passage of the author's text. */
export const webResearchQuerySchema = z.object({
  query: z.string().trim().min(1).max(WEB_QUERY_MAX_LENGTH)
})
