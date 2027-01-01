import { z } from 'zod'
import {
  PipelineOptionSchema as KnownOptionSchema,
  PipelineSchema as SharedPipelineSchema,
  PipelineStepSchema as SharedPipelineStepSchema
} from '../../../shared/pipeline'

/** An option of a kind a newer server added: kept with its name so the screen can say it needs a newer hub. */
const UnknownOptionSchema = z
  .object({ id: z.string(), kind: z.string(), label: z.string() })
  .transform(({ id, label }) => ({ id, kind: 'unknown' as const, label }))

/** One step as the server describes it; its group is any text, so a newer server's group still shows. */
export const PipelineStepSchema = SharedPipelineStepSchema.extend({
  options: z.array(z.union([KnownOptionSchema, UnknownOptionSchema]))
})

/** The pipeline as the server answers it. */
export const PipelineSchema = SharedPipelineSchema.extend({
  steps: z.array(PipelineStepSchema)
})
