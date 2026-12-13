import type { ModelSummary } from '../../../shared/bridge'
import { modelsInUse, modelSteps, splitModel, type PipelineState } from '../../pipeline'
import type { ModelRef } from '../retired-model-notice'
import { MIXED_HINT, UNIFORM_HINT } from './use-model-field.constants'
import type { ModelField } from './use-model-field.types'

/**
 * The model field for the pipeline now. Before the pipeline answers, and on a server without one, the
 * field is the global model as it always was; with one, it is the model the AI steps share or "mixed".
 */
export function modelField(state: PipelineState, global: ModelRef | undefined): ModelField {
  if (state.status !== 'ready') return { kind: 'global', model: global }
  const steps = modelSteps(state.view)
  const used = modelsInUse(state.view)
  if (used.length > 1) return { kind: 'mixed', count: used.length, steps }
  return { kind: 'uniform', model: used[0] ? splitModel(used[0]) : global, steps }
}

/** The name the writer knows a model by: its listed name, or its id when the list lacks it. */
export function modelName(models: ModelSummary[], ref: ModelRef): string {
  return models.find((m) => m.provider === ref.provider && m.id === ref.id)?.name ?? ref.id
}

/** The placeholder of the model field while the AI steps use this many different models. */
export function mixedPlaceholder(count: number): string {
  return `Mixed · ${count} models`
}

/** The line under the model field: none on a server without a pipeline. */
export function fieldHint(field: ModelField): string | undefined {
  if (field.kind === 'global') return undefined
  return field.kind === 'mixed' ? MIXED_HINT : UNIFORM_HINT
}
