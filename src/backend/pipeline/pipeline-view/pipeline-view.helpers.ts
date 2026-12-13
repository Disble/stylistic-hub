import { INSTRUCTIONS_OPTION_ID, NO_MODEL_REASON, PIPELINE_STEP } from '../pipeline-catalog'
import type { OptionDescriptor, StepDescriptor } from '../pipeline-catalog'
import { optionDefault, optionSchema } from '../pipeline-options'
import type { OptionView, PipelineViewInput, StepView } from './pipeline-view.types'

/** The current value of an option: the stored one when it still fits the option, else its default. */
function currentValue(stepId: string, option: OptionDescriptor, input: PipelineViewInput) {
  const { values, instructions } = input
  if (option.kind === 'fastMode') return input.fastMode
  const stored =
    stepId === PIPELINE_STEP.instructions && option.id === INSTRUCTIONS_OPTION_ID
      ? (instructions ?? '')
      : values[stepId]?.[option.id]
  const parsed = optionSchema(option).safeParse(stored)
  return parsed.success ? parsed.data : optionDefault(option)
}

/** One step with its options' values, its model and whether it can run now. */
export function stepView(step: StepDescriptor, input: PipelineViewInput): StepView {
  const { options, ...described } = step
  const view: StepView = {
    ...described,
    available: true,
    options: options.map(
      (option): OptionView =>
        ({
          ...option,
          value: currentValue(step.id, option, input),
          ...(option.kind === 'fastMode' && { supported: input.fastSupported })
        }) as OptionView
    )
  }
  if (!step.usesModel) return view
  const { chosen, effective } = input.resolveModel(step.id)
  view.model = { chosen, effective, fallback: chosen !== null && chosen !== effective }
  if (effective === null) {
    view.available = false
    view.unavailableReason = NO_MODEL_REASON
  }
  return view
}
