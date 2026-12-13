import { z } from 'zod'

/** The option kinds this hub can show and edit. */
const KnownOptionSchema = z.discriminatedUnion('kind', [
  z.object({
    id: z.string(),
    kind: z.literal('toggles'),
    label: z.string(),
    groups: z.array(
      z.object({ id: z.string(), label: z.string(), description: z.string(), defaultOn: z.boolean() })
    ),
    value: z.record(z.string(), z.boolean())
  }),
  z.object({ id: z.string(), kind: z.literal('model'), label: z.string(), value: z.string().nullable() }),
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

/** An option of a kind a newer server added: kept with its name so the screen can say it needs a newer hub. */
const UnknownOptionSchema = z
  .object({ id: z.string(), kind: z.string(), label: z.string() })
  .transform(({ id, label }) => ({ id, kind: 'unknown' as const, label }))

/** One step as the server describes it; its group is any text, so a newer server's group still shows. */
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
  model: z
    .object({ chosen: z.string().nullable(), effective: z.string().nullable(), fallback: z.boolean() })
    .optional(),
  options: z.array(z.union([KnownOptionSchema, UnknownOptionSchema]))
})

/** The pipeline as the server answers it. */
export const PipelineSchema = z.object({
  schemaVersion: z.number(),
  steps: z.array(PipelineStepSchema),
  fastMode: z.boolean()
})
