import type { ModelSummary, PipelineStep } from '../../../shared/bridge'
import type { LiveState } from '../live-state'

/** One step as a card: what it is, the model it runs with, and whether it can be adjusted. */
export interface StepCardProps {
  step: PipelineStep
  /** Names the model the step runs with. */
  models: ModelSummary[]
  selected: boolean
  onSelect(id: string): void
  /** The analysis running now, if any: what it says of this step. */
  live?: LiveState | undefined
}

/** The model line of a card: the model's name, or the reason there is none. */
export interface ModelLine {
  text: string
  /** False when the step has no model to run with. */
  known: boolean
}

/** The style classes of a live badge, by tone. */
export type LiveTone = 'done' | 'working' | 'waiting'

/** The style classes of the icon tile, by tint. */
export type TileTone = 'neutralTile' | 'blueTile' | 'warmTile'
