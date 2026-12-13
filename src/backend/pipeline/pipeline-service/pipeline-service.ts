import { Problem } from '../../analysis/errors'
import {
  INSTRUCTIONS_OPTION_ID,
  PIPELINE_STEP,
  PIPELINE_STEPS,
  type StepDescriptor
} from '../pipeline-catalog'
import { optionValue, validateOptionWrite } from '../pipeline-options'
import { buildPipelineView, type ModelResolution, type StepView } from '../pipeline-view'
import { optionKind, resolveModels, savedModel } from './pipeline-service.helpers'
import type { PipelineService, PipelineServiceDeps } from './pipeline-service.types'

/**
 * The pipeline over its stores: the view the Workflow screen draws, and the writes it makes. The
 * instructions stay in the preferences, where the add-in reads them; every other value lives in the step
 * settings. It checks each write against the catalog, so no step or option is named here.
 */
export function createPipelineService(
  { settings, preferences, effectiveModel, fastSupported }: PipelineServiceDeps,
  catalog: StepDescriptor[] = PIPELINE_STEPS
): PipelineService {
  /** The catalog with the values it holds now. */
  const view: PipelineService['view'] = async () => {
    const values = settings.all()
    const resolved = await resolveModels(catalog, values, effectiveModel)
    return buildPipelineView(
      {
        values,
        instructions: preferences.getCorrectionInstructions(),
        fastMode: preferences.getFastMode(),
        fastSupported: fastSupported ? await fastSupported() : true,
        // The builder asks only for steps that use a model, and each of them was resolved above.
        resolveModel: (id) => resolved[id] as ModelResolution
      },
      catalog
    )
  }

  return {
    view,
    chosenModel: (step) => savedModel(settings.all(), step),

    toggles(step, option) {
      const descriptor = catalog.find((s) => s.id === step)?.options.find((o) => o.id === option)
      if (descriptor?.kind !== 'toggles') return {}
      return optionValue(descriptor, settings.all()[step]?.[option]) as Record<string, boolean>
    },

    async setOption(step, option, value) {
      const checked = validateOptionWrite(step, option, value, catalog)
      if (!checked.ok) {
        throw new Problem(checked.error === 'invalid-value' ? 'invalid_value' : 'not_found', checked.message)
      }
      if (step === PIPELINE_STEP.instructions && option === INSTRUCTIONS_OPTION_ID) {
        preferences.setCorrectionInstructions(checked.value as string)
      } else if (optionKind(catalog, step, option) === 'fastMode') {
        preferences.setFastMode(checked.value as boolean)
      } else if (checked.value === null) {
        settings.delete(step, option)
      } else {
        settings.set(step, option, checked.value)
      }
      // The step exists: the write was checked against the same catalog.
      return (await view()).steps.find((candidate) => candidate.id === step) as NonNullable<StepView>
    },

    async clearModels() {
      settings.deleteModels()
      return view()
    }
  }
}
