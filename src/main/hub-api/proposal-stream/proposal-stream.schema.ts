import { z } from 'zod'

/** The events the server's proposal stream sends, by their `event:` name (docs/api.md). */
export const FrameSchema = z.discriminatedUnion('event', [
  z.object({
    event: z.literal('stage'),
    data: z.object({ stage: z.enum(['reading', 'waiting', 'thinking', 'writing', 'checking']) })
  }),
  z.object({ event: z.literal('thinking'), data: z.object({ text: z.string() }) }),
  z.object({
    event: z.literal('result'),
    data: z.object({ markdown: z.string(), summary: z.string() })
  }),
  z.object({ event: z.literal('problem'), data: z.object({ detail: z.string() }) })
])

/** What a server that streams says about its proposal (`GET /profile/proposal/capabilities`). */
export const CapabilitiesSchema = z.object({
  stream: z.literal(true),
  images: z.boolean().default(false),
  imagesReason: z.string().optional()
})
