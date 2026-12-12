import { z } from 'zod'

/** A tiny answer that still exercises enums, arrays and nested objects. */
export const providerCheckSchema = z.object({
  verdict: z.enum(['correct', 'needs-fix']),
  fixes: z.array(z.object({ original: z.string(), replacement: z.string() }))
})
