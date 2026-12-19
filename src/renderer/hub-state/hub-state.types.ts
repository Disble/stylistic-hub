import type { ModelSummary, ProviderSummary } from '../../shared/bridge'

/** The hub's screens, in navigation order. */
export type Screen = 'home' | 'word' | 'server' | 'provider' | 'library' | 'profiles' | 'workflow' | 'metrics'

/** The signed-in providers and the model the corrections use. */
export interface ProviderState {
  /** Signed in with a credential that works. */
  connected: ProviderSummary[]
  /** Signed in, but the credential stopped working (`authError`): they need a new sign-in. */
  expired: ProviderSummary[]
  model: ModelSummary | undefined
}
