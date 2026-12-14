import { z } from 'zod'

/**
 * The running analyses as the server answers them (`GET /analyses?status=running`, docs/api.md). The hub keeps
 * only what the Workflow canvas shows; `progress` is absent from an analysis of an older hub, so it reads `null`.
 */
export const RunningAnalysesSchema = z.object({
  analyses: z.array(
    z.object({
      id: z.string(),
      documentTitle: z.string().nullable(),
      chunks: z.array(z.object({ status: z.string() })),
      progress: z
        .object({ pass: z.string(), section: z.string() })
        .nullish()
        .transform((progress) => progress ?? null)
    })
  )
})
