import type { ModelSummary, PipelineStep } from '../../../shared/bridge'

/** One step as a card: what it is, the model it runs with, and whether it can be adjusted. */
export interface StepCardProps {
  step: PipelineStep
  /** Names the model the step runs with. */
  models: ModelSummary[]
  selected: boolean
  onSelect(id: string): void
}

/** The model line of a card: the model's name, or the reason there is none. */
export interface ModelLine {
  text: string
  /** False when the step has no model to run with. */
  known: boolean
}

/** The style classes of the icon tile, by tint. */
export type TileTone = 'neutralTile' | 'blueTile' | 'warmTile'
