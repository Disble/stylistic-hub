import type { StatusMarkProps } from '../../explore-view/status-mark'
import type { Step } from '../analysis-view.types'

/** What the panel needs from the view: the step the author selected. */
export interface StepPanelProps {
  step: Step
  /** Every step of the analysis, which a model call's input draws the static check's findings from. */
  steps: Step[]
}

/** The tabs of the panel. */
export type StepTab = 'details' | 'input' | 'output' | 'suggestions'

/** One line of the Details tab: what it is and its value. */
export type Field = [label: string, value: string]

/** A piece of text a step received or returned, with its title and size (empty when the record has no size). */
export interface TextBlock {
  title: string
  size: string
  text: string
  /** Whether the block's tokens are counted here, because the provider reports none for it. */
  estimated: boolean
}

/** A suggestion of a step as its card shows it: the original and the replacement only when it replaces something. */
export interface SuggestionCard {
  id: string
  kind: string
  /** What the author decided; nothing for a suggestion the author never saw. */
  state: StatusMarkProps | undefined
  from: string | undefined
  to: string | undefined
  why: string | undefined
}
