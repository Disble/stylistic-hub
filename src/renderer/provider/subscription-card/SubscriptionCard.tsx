import { PersonCircle20Regular } from '@fluentui/react-icons'
import { OptionCard } from '../option-card'
import { ProviderRow, ProviderRows } from '../provider-row'
import type { SubscriptionCardProps } from './subscription-card.types'

/** Providers with a subscription (OAuth) sign-in, one row each. */
export function SubscriptionCard({ providers, onSignIn, onSignOut }: SubscriptionCardProps) {
  return (
    <OptionCard
      title="Sign in with a subscription"
      icon={PersonCircle20Regular}
      body="Uses your plan. Sign-in opens in your browser, and the hub keeps the session fresh."
    >
      <ProviderRows>
        {providers.map((p) => (
          <ProviderRow
            key={p.id}
            provider={p}
            connected={p.credential === 'oauth'}
            connectedLabel="Connected"
            onSignIn={onSignIn}
            onSignOut={onSignOut}
          />
        ))}
      </ProviderRows>
    </OptionCard>
  )
}
