import type { ReactNode } from 'react'
import type { ProviderSummary } from '../../../shared/bridge'

/** A provider in a connection card: its state, and how to sign in or out of it. */
export interface ProviderRowProps {
  provider: ProviderSummary
  /** True when the provider is signed in with this card's method. */
  connected: boolean
  /** What the badge says while the credential works. */
  connectedLabel: string
  onSignIn(provider: ProviderSummary): void
  onSignOut(provider: ProviderSummary): void
}

/** The rows of a connection card. */
export interface ProviderRowsProps {
  children: ReactNode
}
