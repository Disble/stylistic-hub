import type { ProviderSummary } from '../../../shared/bridge'
import type { LoginAuthType } from '../../../shared/login/login'
import { LOCAL_PROVIDER_ID } from '../../pipeline/model-names/model-names.constants'

/** True when the provider offers this sign-in method. The local server takes none: it has its own card. */
export function offers(provider: ProviderSummary, type: LoginAuthType): boolean {
  return provider.id !== LOCAL_PROVIDER_ID && provider.authMethods.some((m) => m.type === type)
}
