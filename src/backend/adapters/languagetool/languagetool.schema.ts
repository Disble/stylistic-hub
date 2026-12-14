import { z } from 'zod'

/** What `POST /v2/check` answers, reduced to the fields the adapter reads. */
export const checkResponseSchema = z.object({
  matches: z.array(
    z.object({
      message: z.string(),
      replacements: z.array(z.object({ value: z.string() })),
      offset: z.number().int(),
      length: z.number().int(),
      rule: z.object({
        id: z.string(),
        issueType: z.string().optional(),
        category: z.object({ id: z.string() })
      })
    })
  )
})
