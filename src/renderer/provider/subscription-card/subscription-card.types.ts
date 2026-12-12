import type { ProviderSummary } from '../../../shared/bridge'

/** What the SubscriptionCard does with a provider. */
export interface SubscriptionCardProps {
  providers: ProviderSummary[]
  onSignIn(provider: ProviderSummary): void
  onSignOut(provider: ProviderSummary): void
}
