import { z } from 'zod'

/** The switch as the server answers it. */
export const FastModeSchema = z.object({
  enabled: z.boolean(),
  supported: z.boolean(),
  model: z.string().nullable()
})
