import { join } from 'node:path'
import { ModelRuntime, SettingsManager } from '@earendil-works/pi-coding-agent'
import type { ModelSummary, ProviderSummary } from '../../shared/bridge'
import type { PiProvider } from './pi-provider.types'

/**
 * Pi over the hub's own directory (`userData/pi`): credentials in `auth.json`, the chosen model in
 * Pi's `settings.json`. Providers and sign-in methods are exactly what Pi offers (S5).
 */
export async function createPiProvider(agentDir: string): Promise<PiProvider> {
  const runtime = await ModelRuntime.create({
    authPath: join(agentDir, 'auth.json'),
    modelsPath: join(agentDir, 'models.json'),
    allowModelNetwork: false
  })
  const settings = SettingsManager.create(agentDir, agentDir)

  /**
   * Why a stored credential no longer works. Pi refreshes a subscription token that expires within five
   * minutes, which is one request to the provider's sign-in service and no model call; otherwise it only
   * reads the credential. An API key is not checked against the provider.
   */
  const authError = async (providerId: string): Promise<string | undefined> => {
    try {
      await runtime.getAuth(providerId)
      return undefined
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  const listModels = async (): Promise<ModelSummary[]> =>
    (await runtime.getAvailable()).map((m) => ({ provider: m.provider, id: m.id, name: m.name }))

  return {
    async listProviders() {
      // Availability refreshes the runtime's view of credentials another process wrote.
      await runtime.getAvailable()
      const providers = await Promise.all(
        runtime.getProviders().map(async (p): Promise<ProviderSummary> => {
          const configured = runtime.getProviderAuthStatus(p.id).configured
          const error = configured ? await authError(p.id) : undefined
          return {
            id: p.id,
            name: p.name,
            configured,
            ...(configured && { credential: runtime.isUsingOAuth(p.id) ? 'oauth' : 'api_key' }),
            ...(error === undefined ? {} : { authError: error }),
            authMethods: [
              ...(p.auth.oauth
                ? [{ type: 'oauth' as const, label: p.auth.oauth.loginLabel ?? p.auth.oauth.name }]
                : []),
              ...(p.auth.apiKey?.login ? [{ type: 'api_key' as const, label: p.auth.apiKey.name }] : [])
            ]
          }
        })
      )
      return providers.sort((a, b) => a.name.localeCompare(b.name))
    },

    listModels,

    async getModel() {
      const provider = settings.getDefaultProvider()
      const id = settings.getDefaultModel()
      return (await listModels()).find((m) => m.provider === provider && m.id === id)
    },

    async getRetiredModel() {
      const provider = settings.getDefaultProvider()
      const id = settings.getDefaultModel()
      if (!provider || !id) return undefined
      // The whole catalog, signed in or not: a signed-out provider keeps its models, a retired one does not.
      await runtime.getAvailable()
      return runtime.getModel(provider, id) ? undefined : { provider, id }
    },

    async setModel(provider, modelId) {
      const model = (await listModels()).find((m) => m.provider === provider && m.id === modelId)
      if (!model)
        throw new Error(`Model ${provider}/${modelId} is not available; sign in to its provider first`)
      settings.setDefaultModelAndProvider(provider, modelId)
      await settings.flush()
      return model
    },

    async login(providerId, type, interaction) {
      await runtime.login(providerId, type, interaction, {
        getDeviceId: () => settings.getOrCreateDeviceId()
      })
    },

    logout: (providerId) => runtime.logout(providerId),

    async reload() {
      await runtime.refresh({ allowNetwork: false })
    }
  }
}
