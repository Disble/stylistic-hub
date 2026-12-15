import { Badge, Button, Text } from '@fluentui/react-components'
import { useStyles } from './provider-row.constants'
import type { ProviderRowProps, ProviderRowsProps } from './provider-row.types'

/** The list that holds a card's provider rows. */
export function ProviderRows({ children }: ProviderRowsProps) {
  return <ul className={useStyles().rows}>{children}</ul>
}

/** One provider: its name, whether its credential works, and the sign-in or sign-out that applies. */
export function ProviderRow({
  provider: p,
  connected,
  connectedLabel,
  onSignIn,
  onSignOut
}: ProviderRowProps) {
  const styles = useStyles()
  return (
    <li aria-label={p.name} className={styles.row}>
      <Text className={styles.rowName}>{p.name}</Text>
      {connected && (
        <Badge appearance="tint" color={p.authError ? 'danger' : 'success'}>
          {p.authError ? 'Sign-in expired' : connectedLabel}
        </Badge>
      )}
      {(!connected || p.authError) && (
        <Button size="small" onClick={() => onSignIn(p)}>
          {connected ? 'Sign in again' : 'Sign in'}
        </Button>
      )}
      {connected && (
        <Button size="small" appearance="subtle" onClick={() => onSignOut(p)}>
          Sign out
        </Button>
      )}
    </li>
  )
}
