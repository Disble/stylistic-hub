import { PIPELINE_STEPS } from './pipeline-catalog.constants'
import type { StepDescriptor } from './pipeline-catalog.types'

/** The step with this id in the catalog, or nothing when the catalog has none. */
export function stepById(id: string, catalog: StepDescriptor[] = PIPELINE_STEPS): StepDescriptor | undefined {
  return catalog.find((step) => step.id === id)
}
