import type { OptionKind } from '../pipeline-catalog'

/** A model as Pi names it: the provider, then the model's own id, which may itself contain slashes. */
export const MODEL_REFERENCE = /^[^/\s]+\/\S+$/

/** What an option of each kind holds until someone changes it: no switch changed, the global model, an empty text. */
export const OPTION_DEFAULTS: Record<OptionKind, unknown> = {
  toggles: {},
  model: null,
  text: '',
  fastMode: false
}
