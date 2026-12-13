import type { ModelSummary, PipelineStep } from '../../../shared/bridge'
import { countInstructions, instructionsLabel } from '../instructions'
import { modelName } from '../../pipeline'
import { NO_MODEL } from './step-card.constants'
import type { ModelLine, TileTone } from './step-card.types'

/** What a card says about the model: its name, "No model yet", or nothing for a step with no model. */
export function modelLine(step: PipelineStep, models: ModelSummary[]): ModelLine | undefined {
  if (!step.usesModel) return undefined
  const effective = step.model?.effective
  return effective ? { text: modelName(models, effective), known: true } : { text: NO_MODEL, known: false }
}

/** What a card says about the instructions the step holds, for a step that has a text option. */
export function instructionsLine(step: PipelineStep): string | undefined {
  const text = step.options.find((option) => option.kind === 'text')
  return text?.kind === 'text' ? instructionsLabel(countInstructions(text.value)) : undefined
}

/** The tint of the icon tile: grey for a step the hub handles, warm for one that runs on request, else blue. */
export function tileTone(step: PipelineStep): TileTone {
  if (step.fixed) return 'neutralTile'
  return step.group === 'on-request' ? 'warmTile' : 'blueTile'
}
