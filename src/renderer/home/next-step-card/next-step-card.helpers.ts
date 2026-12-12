import { DocumentText24Regular, Server24Regular, Sparkle24Regular } from '@fluentui/react-icons'
import type { ServerStatus } from '../../../shared/bridge'
import { expiredProvider, type ProviderState } from '../../hub-state'
import { SERVER_STEP } from './next-step-card.constants'
import type { NextStep } from './next-step-card.types'

/** The first step that is not done, in the order the setup has to happen. */
export function nextStep(server: ServerStatus, provider: ProviderState, word: boolean): NextStep | undefined {
  if (server.state !== 'running')
    return {
      ...SERVER_STEP[server.state],
      action: 'Open Server',
      screen: 'server',
      icon: Server24Regular
    } satisfies NextStep
  const expired = expiredProvider(provider)
  if (expired)
    return {
      title: `Sign in to ${expired.name} again`,
      body: 'Your sign-in expired and could not be renewed, so corrections fail until you sign in again.',
      action: 'Sign in again',
      screen: 'provider',
      icon: Sparkle24Regular
    } satisfies NextStep
  if (!provider.connected.length)
    return {
      title: 'Connect an AI provider',
      body: 'Stylistic uses your own AI account. Sign in with a subscription, paste an API key or use a local model.',
      action: 'Connect a provider',
      screen: 'provider',
      icon: Sparkle24Regular
    } satisfies NextStep
  if (!provider.model)
    return {
      title: 'Choose a model for corrections',
      body: 'You are signed in. Pick the model Stylistic writes its suggestions with.',
      action: 'Choose a model',
      screen: 'provider',
      icon: Sparkle24Regular
    } satisfies NextStep
  if (!word)
    return {
      title: 'Add Stylistic to Word',
      body: 'Windows asks once to trust the hub’s certificate. After that Stylistic shows up in your Word documents, with no restart.',
      action: 'Add to Word',
      screen: 'word',
      icon: DocumentText24Regular
    } satisfies NextStep
  return undefined
}
