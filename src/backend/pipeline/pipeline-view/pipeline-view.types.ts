import type { FastModeOption, OptionDescriptor, PipelineGroup, StepIcon } from '../pipeline-catalog'

/** The model a step is given to resolve: its own choice and the one it would really run with. */
export interface ModelResolution {
  /** The `provider/id` the user chose for this step, or nothing when it follows the global model. */
  chosen: string | null
  /** The `provider/id` the step runs with now, or nothing when no model exists at all. */
  effective: string | null
}

/** The model of a step as the view reports it. */
interface ModelView extends ModelResolution {
  /** The choice is not honored: the step runs with the global model instead. */
  fallback: boolean
}

/** The type of the value each kind of option holds. */
interface OptionValues {
  toggles: Record<string, boolean>
  model: string | null
  text: string
  fastMode: boolean
}

/** An option with the value its kind holds. */
type WithValue<O> = O extends FastModeOption
  ? O & { value: boolean; supported: boolean }
  : O extends OptionDescriptor
    ? O & { value: OptionValues[O['kind']] }
    : never

/** One option of a step with its current value. */
export type OptionView = WithValue<OptionDescriptor>

/** One step as the hub draws it. */
export interface StepView {
  id: string
  group: PipelineGroup
  order: number
  fixed: boolean
  usesModel: boolean
  title: string
  icon?: StepIcon
  summary: string
  description: string
  modelHint?: string
  /** False when a runtime condition keeps the step from running; `unavailableReason` says which. */
  available: boolean
  unavailableReason?: string
  /** Only for a step that uses a model. */
  model?: ModelView
  options: OptionView[]
}

/** The pipeline with its current values, as `GET /api/v1/pipeline` serves it. */
export interface PipelineView {
  schemaVersion: 1
  steps: StepView[]
  fastMode: boolean
}

/** What the view is built from: values live elsewhere, the view only reads them. */
export interface PipelineViewInput {
  /** The stored value of each option, by step id and then option id. */
  values: Record<string, Record<string, unknown>>
  /** The correction instructions, which live in the preferences and not with the step's options. */
  instructions: string | null
  fastMode: boolean
  /** Whether the model chosen on the Provider screen has a faster tier, so the switch can do something. */
  fastSupported: boolean
  /** Which model a step has chosen and which it would run with. */
  resolveModel(stepId: string): ModelResolution
}
