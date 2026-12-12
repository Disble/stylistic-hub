import { Badge, Button, Text } from '@fluentui/react-components'
import { PersonCircle20Regular } from '@fluentui/react-icons'
import { OptionCard } from '../option-card'
import { useStyles } from './subscription-card.constants'
import type { SubscriptionCardProps } from './subscription-card.types'

/** Providers with a subscription (OAuth) sign-in, one row each. */
export function SubscriptionCard({ providers, onSignIn, onSignOut }: SubscriptionCardProps) {
  const styles = useStyles()
  return (
    <OptionCard
      title="Sign in with a subscription"
      icon={PersonCircle20Regular}
      body="Uses your plan. Sign-in opens in your browser, and the hub keeps the session fresh."
    >
      <ul className={styles.rows}>
        {providers.map((p) => (
          <li key={p.id} aria-label={p.name} className={styles.row}>
            <Text className={styles.rowName}>{p.name}</Text>
            {p.authError ? (
              <>
                <Badge appearance="tint" color="danger">
                  Sign-in expired
                </Badge>
                <Button size="small" onClick={() => onSignIn(p)}>
                  Sign in again
                </Button>
                <Button size="small" appearance="subtle" onClick={() => onSignOut(p)}>
                  Sign out
                </Button>
              </>
            ) : p.configured ? (
              <>
                <Badge appearance="tint" color="success">
                  Connected
                </Badge>
                <Button size="small" appearance="subtle" onClick={() => onSignOut(p)}>
                  Sign out
                </Button>
              </>
            ) : (
              <Button size="small" onClick={() => onSignIn(p)}>
                Sign in
              </Button>
            )}
          </li>
        ))}
      </ul>
    </OptionCard>
  )
}
