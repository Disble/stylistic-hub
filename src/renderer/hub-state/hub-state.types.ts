import type { ModelSummary, ProviderSummary } from '../../shared/bridge'

/** The hub's screens, in navigation order. */
export type Screen =
  | 'home'
  | 'word'
  | 'obsidian'
  | 'profiles'
  | 'progress'
  | 'server'
  | 'provider'
  | 'library'
  | 'workflow'
  | 'metrics'
  | 'datasets'
  | 'experiments'
  | 'settings'

/** The signed-in providers and the model the corrections use. */
export interface ProviderState {
  /** Signed in with a credential that works. */
  connected: ProviderSummary[]
  /** Signed in, but the credential stopped working (`authError`): they need a new sign-in. */
  expired: ProviderSummary[]
  model: ModelSummary | undefined
}
