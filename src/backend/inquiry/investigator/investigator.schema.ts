import { z } from 'zod'

/** The investigator's answer; one with no text is refused, and webSuggested may only be true. */
export const investigatorAnswerSchema = z.object({
  answer: z.string().trim().min(1),
  webSuggested: z.literal(true).optional()
})

/** One numbered source as a specialist or web tool returned it in this turn. */
const toolSourceSchema = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  url: z.url({ protocol: /^https?$/ }),
  kind: z.enum(['specialist', 'web']),
  consultedAt: z.string().optional()
})

/** The sources a tool call returned, checked before the Hub can cite them. */
export const toolSourcesSchema = z.array(toolSourceSchema)
