import type { STEP_ICONS } from './pipeline-catalog.constants'

/** Where a step sits on the canvas: the groups the hub draws, left to right and then below. */
export type PipelineGroup = 'input' | 'analysis' | 'output' | 'learning' | 'on-request'

/** The name of a step's picture. */
export type StepIcon = (typeof STEP_ICONS)[number]

/** The closed set of option kinds; the renderer knows these, never the steps. */
export type OptionKind = 'toggles' | 'model' | 'text' | 'fastMode'

/** What every option declares. */
interface OptionBase {
  id: string
  label: string
}

/** One switch of a toggles option: a group of checks the user can turn off. */
interface ToggleGroup {
  id: string
  label: string
  /** What the group checks, in plain words, under its label. */
  description: string
  /** Whether the group is on until someone changes it; the recommended setting. */
  defaultOn: boolean
}

/** A list of switches, one per group of checks. */
interface TogglesOption extends OptionBase {
  kind: 'toggles'
  groups: ToggleGroup[]
}

/** The model a step uses: `provider/id`, or nothing to use the global model. */
export interface ModelOption extends OptionBase {
  kind: 'model'
}

/** A free text with a longest length. */
interface TextOption extends OptionBase {
  kind: 'text'
  maxLength: number
  /** An example shown while the text is empty. */
  placeholder?: string
}

/** The switch for the faster tier of the provider; it lives in the preferences, where the add-in reads it. */
export interface FastModeOption extends OptionBase {
  kind: 'fastMode'
  /** What the switch does, in plain words. */
  description: string
}

/** One adjustable thing of a step. */
export type OptionDescriptor = TogglesOption | ModelOption | TextOption | FastModeOption

/** A step as the catalog declares it: what it is, where it sits and what can be adjusted. */
export interface StepDescriptor {
  id: string
  group: PipelineGroup
  /** Position on the canvas, left to right; only the order matters, not the value. */
  order: number
  /** The step cannot be adjusted; its panel only explains it. */
  fixed: boolean
  /** The step calls a model, so it has a model option and needs a signed-in provider. */
  usesModel: boolean
  title: string
  /** The picture on the step's card. */
  icon?: StepIcon
  /** One line for the step's card. */
  summary: string
  /** The explanation in the step's panel. */
  description: string
  /** Advice on which model suits the step; only steps that use a model have it. */
  modelHint?: string
  options: OptionDescriptor[]
}

/** A step as written in the catalog: its model option is added by rule, never repeated here. */
export type StepDefinition = Omit<StepDescriptor, 'options'> & { options?: OptionDescriptor[] }
