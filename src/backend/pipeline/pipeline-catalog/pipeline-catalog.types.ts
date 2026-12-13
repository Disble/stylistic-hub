/** Where a step sits on the canvas: the groups the hub draws, left to right and then below. */
export type PipelineGroup = 'input' | 'analysis' | 'output' | 'learning' | 'on-request'

/** The closed set of option kinds; the renderer knows these, never the steps. */
export type OptionKind = 'toggles' | 'model' | 'text'

/** What every option declares. */
interface OptionBase {
  id: string
  label: string
}

/** A list of switches, one per group of checks. */
interface TogglesOption extends OptionBase {
  kind: 'toggles'
  groups: { id: string; label: string }[]
}

/** The model a step uses: `provider/id`, or nothing to use the global model. */
export interface ModelOption extends OptionBase {
  kind: 'model'
}

/** A free text with a longest length. */
interface TextOption extends OptionBase {
  kind: 'text'
  maxLength: number
}

/** One adjustable thing of a step. */
export type OptionDescriptor = TogglesOption | ModelOption | TextOption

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
