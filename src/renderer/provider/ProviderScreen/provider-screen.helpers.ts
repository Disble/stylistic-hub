import type { ProviderSummary } from '../../../shared/bridge'
import type { LoginAuthType } from '../../../shared/login/login'

/** True when the provider offers this sign-in method. */
export function offers(provider: ProviderSummary, type: LoginAuthType): boolean {
  return provider.authMethods.some((m) => m.type === type)
}
