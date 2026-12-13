import { createRoute, z } from '@hono/zod-openapi'
import { STEP_ICONS } from '../../../pipeline/pipeline-catalog'
import { problemResponse } from '../problem'
import { refused, security } from './api-v1.constants'
import { json } from './api-v1.helpers'

/** One adjustable thing of a step, with its current value; the renderer knows these kinds, never the steps. */
const OptionSchema = z
  .discriminatedUnion('kind', [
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
  .openapi('PipelineOption')

/** One step of the pipeline: what it is, where it sits, the model it runs with and what can be adjusted. */
const PipelineStepSchema = z
  .object({
    id: z.string(),
    group: z.enum(['input', 'analysis', 'output', 'learning', 'on-request']),
    order: z.number().int(),
    fixed: z.boolean(),
    usesModel: z.boolean(),
    title: z.string(),
    icon: z.enum(STEP_ICONS).optional(),
    summary: z.string(),
    description: z.string(),
    modelHint: z.string().optional(),
    available: z.boolean(),
    unavailableReason: z.string().optional(),
    model: z
      .object({
        chosen: z.string().nullable(),
        effective: z.string().nullable(),
        fallback: z.boolean()
      })
      .optional()
      .openapi({
        description:
          '`chosen` is the `provider/id` saved for this step, or null to follow the global model; `effective` is what it runs with now, or null when no model exists; `fallback` is true when the choice is not honored.'
      }),
    options: z.array(OptionSchema)
  })
  .openapi('PipelineStep')

/** The analysis pipeline with its current values. */
const PipelineSchema = z
  .object({
    schemaVersion: z.literal(1),
    steps: z.array(PipelineStepSchema),
    fastMode: z.boolean()
  })
  .openapi('Pipeline')

/** The step and option a write names. */
const OptionParamsSchema = z.object({ step: z.string().min(1), option: z.string().min(1) })

/** The value to store for an option; unknown fields are refused. Its kind decides what a valid value is. */
const SaveOptionSchema = z.object({ value: z.unknown() }).strict().openapi('SavePipelineOption')

/** The routes of the pipeline, reached with the hub token only: no module scope includes them. */
export const pipelineRoutes = {
  pipeline: createRoute({
    method: 'get',
    path: '/pipeline',
    security,
    summary: 'The analysis pipeline: its steps, what can be adjusted in each and the model each runs with',
    responses: { 200: json(PipelineSchema, 'The pipeline'), 401: refused[401] }
  }),
  savePipelineOption: createRoute({
    method: 'put',
    path: '/pipeline/steps/{step}/options/{option}',
    security,
    summary:
      'Save one option of one step; a model option takes `provider/id`, or null to follow the global model',
    request: {
      params: OptionParamsSchema,
      body: { required: true, content: { 'application/json': { schema: SaveOptionSchema } } }
    },
    responses: {
      200: json(PipelineStepSchema, 'The step as saved'),
      ...refused,
      404: problemResponse('No such step or option'),
      422: problemResponse('The value is not valid for the option')
    }
  }),
  clearPipelineModels: createRoute({
    method: 'delete',
    path: '/pipeline/models',
    security,
    summary: 'Forget the model chosen for every step, so all of them follow the global model',
    responses: { 200: json(PipelineSchema, 'The pipeline'), 401: refused[401] }
  })
}
