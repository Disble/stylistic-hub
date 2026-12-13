import type { ModelSummary, PipelineStep } from '../../../shared/bridge'
import { countInstructions, instructionsLabel } from '../instructions'
import { modelName } from '../../pipeline'
import { NO_MODEL } from './step-card.constants'

/** What a card says about the model: its name, "No model yet", or nothing for a step with no model. */
export function modelLine(step: PipelineStep, models: ModelSummary[]): string | undefined {
  if (!step.usesModel) return undefined
  const effective = step.model?.effective
  return effective ? modelName(models, effective) : NO_MODEL
}

/** What a card says about the instructions the step holds, for a step that has a text option. */
export function instructionsLine(step: PipelineStep): string | undefined {
  const text = step.options.find((option) => option.kind === 'text')
  return text?.kind === 'text' ? instructionsLabel(countInstructions(text.value)) : undefined
}
