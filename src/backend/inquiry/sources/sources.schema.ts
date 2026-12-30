import { z } from 'zod'

/** What the model supplies to either specialist tool: one trimmed, non-empty query. */
export const researchQuerySchema = z.object({ query: z.string().trim().min(1) })
