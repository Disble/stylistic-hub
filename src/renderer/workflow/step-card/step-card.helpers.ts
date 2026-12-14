import type { ModelSummary, PipelineStep } from '../../../shared/bridge'
import { countInstructions, instructionsLabel } from '../instructions'
import { modelName } from '../../pipeline'
import { NO_MODEL } from './step-card.constants'
import type { LiveState } from '../live-state'
import type { LiveTone, ModelLine, TileTone } from './step-card.types'

/** What a card says about the model: its name, "No model yet", or nothing for a step with no model. */
export function modelLine(step: PipelineStep, models: ModelSummary[]): ModelLine | undefined {
  if (!step.usesModel) return undefined
  const effective = step.model?.effective
  return effective ? { text: modelName(models, effective), known: true } : { text: NO_MODEL, known: false }
}

/** The tone of a live badge: green once done, blue while working, grey for what has yet to come. */
export function liveTone(badge: NonNullable<LiveState['badges'][string]>): LiveTone {
  if (badge === 'Done') return 'done'
  return badge === 'Working' ? 'working' : 'waiting'
}

/** How much of the bar the working step fills, in whole percent: 3 sections of 8 is 37%. */
export function barPercent({ k, n }: LiveState['section']): number {
  return n === 0 ? 0 : Math.floor((k / n) * 100)
}

/** What a card says about the instructions the step holds, for a step that has a text option. */
export function instructionsLine(step: PipelineStep): string | undefined {
  const text = step.options.find((option) => option.kind === 'text')
  return text?.kind === 'text' ? instructionsLabel(countInstructions(text.value)) : undefined
}

/** What a card says about its switches, for a step that has a toggles option: how many of its checks are on. */
export function togglesLine(step: PipelineStep): string | undefined {
  const toggles = step.options.find((option) => option.kind === 'toggles')
  if (toggles?.kind !== 'toggles') return undefined
  const on = toggles.groups.filter((group) => toggles.value[group.id] ?? group.defaultOn).length
  return `${on} of ${toggles.groups.length} checks on`
}

/** The tint of the icon tile: grey for a step the hub handles, warm for one that runs on request, else blue. */
export function tileTone(step: PipelineStep): TileTone {
  if (step.fixed) return 'neutralTile'
  return step.group === 'on-request' ? 'warmTile' : 'blueTile'
}
