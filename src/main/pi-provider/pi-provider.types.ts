import type { ModelSummary, ProviderSummary } from '../../shared/bridge'
import type { LoginAuthType, LoginInteraction } from '../../shared/login/login'

/** What the Provider screen can do with Pi: sign in and out, and choose the model. */
export interface PiProvider {
  listProviders(): Promise<ProviderSummary[]>
  /** Models of the signed-in providers. */
  listModels(): Promise<ModelSummary[]>
  /** The chosen model, while its provider is still signed in. */
  getModel(): Promise<ModelSummary | undefined>
  /** The chosen model when Pi's catalog no longer has it, signed in or not; undefined otherwise. */
  getRetiredModel(): Promise<{ provider: string; id: string } | undefined>
  setModel(provider: string, modelId: string): Promise<ModelSummary>
  /** Runs one of Pi's own login flows; Pi stores the credential. */
  login(providerId: string, type: LoginAuthType, interaction: LoginInteraction): Promise<void>
  logout(providerId: string): Promise<void>
  /** Reads `models.json` again, after the hub changed the local model. */
  reload(): Promise<void>
}
