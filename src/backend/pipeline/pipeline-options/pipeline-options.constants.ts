import type { OptionKind } from '../pipeline-catalog'

/** A model as Pi names it: the provider, then the model's own id, which may itself contain slashes. */
export const MODEL_REFERENCE = /^[^/\s]+\/\S+$/

/** What an option of each kind holds until someone changes it: the global model, an empty text; a toggles option is computed from its groups. */
export const OPTION_DEFAULTS: Record<Exclude<OptionKind, 'toggles'>, unknown> = {
  model: null,
  text: '',
  fastMode: false
}
