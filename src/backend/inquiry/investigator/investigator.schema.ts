import { z } from 'zod'

/** One alternative option; its limits are checked after the answer, never by rejecting the model answer. */
const answerAlternative = z.object({
  intent: z.string(),
  text: z.string()
})

/** The optional structured alternatives; cleaning drops bad or extra options afterwards. */
const answerAlternatives = z.object({
  title: z.string(),
  options: z.array(answerAlternative)
})

/** The investigator's answer; one with no text is refused, and webSuggested may only be true. */
export const investigatorAnswerSchema = z.object({
  answer: z.string().trim().min(1),
  webSuggested: z.literal(true).optional()
})

/** The answer schema when the client accepts alternatives, so one bad option never rejects the answer. */
export const investigatorAnswerWithAlternativesSchema = investigatorAnswerSchema.extend({
  alternatives: answerAlternatives.optional()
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
