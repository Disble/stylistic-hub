import { z } from 'zod'

/** One search result as the public Keenable JSON endpoint returns it, reduced to the fields the adapter reads. */
const keenableResultSchema = z.object({
  title: z.string(),
  url: z.string(),
  snippet: z.string().nullish()
})

/** The public Keenable search reply; unknown fields are ignored. */
export const keenableReplySchema = z.object({
  results: z.array(keenableResultSchema)
})
