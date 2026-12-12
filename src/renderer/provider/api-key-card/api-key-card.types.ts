import type { ProviderSummary } from '../../../shared/bridge'

/** What the ApiKeyCard does with a provider. */
export interface ApiKeyCardProps {
  providers: ProviderSummary[]
  onSignIn(provider: ProviderSummary): void
  onSignOut(provider: ProviderSummary): void
}
