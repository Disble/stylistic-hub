import { join } from 'node:path'
import type { Api, Model } from '@earendil-works/pi-ai'
import { ModelRuntime, SettingsManager } from '@earendil-works/pi-coding-agent'

/**
 * The backend's view of Pi over the hub's directory, shared with the main process: the runtime
 * that sends requests, and the model chosen on the Provider screen. Pi's file lock keeps the two
 * processes from racing on `auth.json` (token refresh, sign-in).
 */
export async function createChosenModel(agentDir: string) {
  const runtime = await ModelRuntime.create({
    authPath: join(agentDir, 'auth.json'),
    modelsPath: join(agentDir, 'models.json'),
    allowModelNetwork: false
  })
  const settings = SettingsManager.create(agentDir, agentDir)

  /** The model Pi offers under this provider and id, once its provider is signed in; nothing otherwise. */
  const find = async (provider: string, id: string): Promise<Model<Api> | undefined> => {
    const offered = async () => (await runtime.getAvailable(provider)).find((m) => m.id === id)
    // The hub may have added it to models.json (a local model) after this runtime read the file.
    return (await offered()) ?? (await runtime.refresh({ allowNetwork: false }), await offered())
  }

  /** The model Pi offers right now for a `provider/id`, rereading the list so a removal counts immediately. */
  const findCurrent = async (provider: string, id: string): Promise<Model<Api> | undefined> => {
    await runtime.refresh({ allowNetwork: false })
    return (await runtime.getAvailable(provider)).find((m) => m.id === id)
  }

  /** The chosen model while its provider is signed in; re-read on every call, since main changes it. */
  const getModel = async (): Promise<Model<Api> | undefined> => {
    await settings.reload()
    const provider = settings.getDefaultProvider()
    const id = settings.getDefaultModel()
    if (!provider || !id) return undefined
    return find(provider, id)
  }

  /**
   * The model a pipeline step runs with, the one place that decides it: the step's own `provider/id` while Pi
   * still offers it, otherwise the model chosen on the Provider screen. A choice whose provider signed out,
   * whose model Pi retired, or that is not `provider/id` falls back, so an analysis never fails over it.
   */
  const modelFor = async (chosen: string | null): Promise<Model<Api> | undefined> => {
    const slash = chosen?.indexOf('/') ?? -1
    const own =
      chosen && slash > 0 && slash < chosen.length - 1
        ? await find(chosen.slice(0, slash), chosen.slice(slash + 1))
        : undefined
    return own ?? getModel()
  }

  /** The exact model for a `provider/id` against the current list, only while Pi still offers it and its provider is signed in. */
  const modelById = async (id: string | null): Promise<Model<Api> | undefined> => {
    const slash = id?.indexOf('/') ?? -1
    return id && slash > 0 && slash < id.length - 1
      ? findCurrent(id.slice(0, slash), id.slice(slash + 1))
      : undefined
  }

  /**
   * The usable models of the signed-in providers, as `{ id: 'provider/model', name, provider? }`, where
   * `provider` is Pi's display name for its provider when it has one; never credentials.
   */
  const listModels = async (
    signal?: AbortSignal
  ): Promise<{ id: string; name: string; provider?: string }[]> => {
    await runtime.refresh({ allowNetwork: false })
    const available = await runtime.getAvailable(undefined, signal ? { signal } : undefined)
    return available.map((model) => {
      const provider = runtime.getProvider(model.provider)?.name
      return {
        id: `${model.provider}/${model.id}`,
        name: model.name,
        ...(provider ? { provider } : {})
      }
    })
  }

  return { runtime, getModel, modelFor, modelById, listModels }
}
