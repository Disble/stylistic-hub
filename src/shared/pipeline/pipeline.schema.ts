import { z } from 'zod'

/** One adjustable thing of a step, with its current value; the hub knows these kinds, never the steps. */
export const PipelineOptionSchema = z.discriminatedUnion('kind', [
  z.object({
    id: z.string(),
    kind: z.literal('toggles'),
    label: z.string(),
    groups: z.array(
      z.object({ id: z.string(), label: z.string(), description: z.string(), defaultOn: z.boolean() })
    ),
    value: z.record(z.string(), z.boolean())
  }),
  z.object({
    id: z.string(),
    kind: z.literal('model'),
    label: z.string(),
    value: z.string().nullable()
  }),
  z.object({
    id: z.string(),
    kind: z.literal('text'),
    label: z.string(),
    maxLength: z.number().int(),
    placeholder: z.string().optional(),
    value: z.string()
  }),
  z.object({
    id: z.string(),
    kind: z.literal('fastMode'),
    label: z.string(),
    description: z.string(),
    value: z.boolean(),
    supported: z.boolean()
  })
])

/** The model of a step: its own choice, what it runs with now and whether the choice is not honored. */
export const PipelineModelSchema = z.object({
  chosen: z.string().nullable(),
  effective: z.string().nullable(),
  fallback: z.boolean()
})

/** One step as the server describes it; a client may accept a group or icon a newer server adds. */
export const PipelineStepSchema = z.object({
  id: z.string(),
  group: z.string(),
  order: z.number(),
  fixed: z.boolean(),
  usesModel: z.boolean(),
  title: z.string(),
  /** A picture name the hub may not know (a newer server's); the card then draws a generic one. */
  icon: z.string().optional(),
  summary: z.string(),
  description: z.string(),
  modelHint: z.string().optional(),
  available: z.boolean(),
  unavailableReason: z.string().optional(),
  model: PipelineModelSchema.optional(),
  options: z.array(PipelineOptionSchema)
})

/** The analysis pipeline with its current values. */
export const PipelineSchema = z.object({
  schemaVersion: z.number(),
  steps: z.array(PipelineStepSchema),
  fastMode: z.boolean()
})
