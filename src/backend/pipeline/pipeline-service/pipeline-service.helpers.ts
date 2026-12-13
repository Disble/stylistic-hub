import type { OptionKind, StepDescriptor } from '../pipeline-catalog'
import { MODEL_OPTION } from '../pipeline-catalog'
import { optionSchema } from '../pipeline-options'
import type { ModelResolution } from '../pipeline-view'
import type { PipelineServiceDeps } from './pipeline-service.types'

/** The model saved for a step, when it is a well-formed `provider/id`; anything else counts as no choice. */
export function savedModel(values: Record<string, Record<string, unknown>>, step: string): string | null {
  const parsed = optionSchema(MODEL_OPTION).safeParse(values[step]?.[MODEL_OPTION.id])
  return parsed.success ? (parsed.data as string | null) : null
}

/** The kind of an option of the catalog, or nothing when the step or option is not there. */
export function optionKind(catalog: StepDescriptor[], step: string, option: string): OptionKind | undefined {
  return catalog.find((s) => s.id === step)?.options.find((o) => o.id === option)?.kind
}

/** Which model each step that uses a model has chosen and would really run with, resolved together. */
export async function resolveModels(
  catalog: StepDescriptor[],
  values: Record<string, Record<string, unknown>>,
  effectiveModel: PipelineServiceDeps['effectiveModel']
): Promise<Record<string, ModelResolution>> {
  const steps = catalog.filter((step) => step.usesModel)
  const resolutions = await Promise.all(
    steps.map(async (step): Promise<[string, ModelResolution]> => {
      const chosen = savedModel(values, step.id)
      return [step.id, { chosen, effective: await effectiveModel(chosen) }]
    })
  )
  return Object.fromEntries(resolutions)
}
