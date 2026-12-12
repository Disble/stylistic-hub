import type { ModelSummary } from '../../../shared/bridge'

/** Value of a model option: provider ids never contain a slash, model ids may. */
export function modelValue(model: ModelSummary): string {
  return `${model.provider}/${model.id}`
}
