import { useCallback, useEffect, useState } from 'react'
import type {
  LanguageToolStatus,
  Library,
  LibraryComponent,
  ProviderSummary,
  ServerStatus,
  WordStatus
} from '../../shared/bridge'
import { withoutIpcPrefix } from './hub-state.helpers'
import { LEGACY_WORD_MODULE_ID, WORD_MODULE_ID } from './hub-state.constants'
import type { ProviderState } from './hub-state.types'

/** The local server's status, kept current by the main process's notifications. */
export function useServerStatus(): ServerStatus | undefined {
  const [status, setStatus] = useState<ServerStatus | undefined>()

  useEffect(() => {
    let live = true
    void window.hub.server.status().then((current) => live && setStatus(current))
    const unsubscribe = window.hub.server.onStatus(setStatus)
    return () => {
      live = false
      unsubscribe()
    }
  }, [])

  return status
}

/** The static checks' download state, read once and then kept current by the main process's notifications. */
export function useLanguageToolStatus(): LanguageToolStatus | undefined {
  const [status, setStatus] = useState<LanguageToolStatus | undefined>()

  useEffect(() => {
    let live = true
    void window.hub.languageTool.status().then((current) => live && setStatus(current))
    const unsubscribe = window.hub.languageTool.onStatus(setStatus)
    return () => {
      live = false
      unsubscribe()
    }
  }, [])

  return status
}

/** Word's status with this hub, read again whenever `refresh` is called and after each catalog check. */
export function useWordStatus(): { status: WordStatus | undefined; refresh: () => void } {
  const [status, setStatus] = useState<WordStatus | undefined>()
  const [reloads, setReloads] = useState(0)
  const refresh = useCallback(() => setReloads((n) => n + 1), [])

  useEffect(() => {
    let live = true
    void window.hub.word
      .status()
      .then((current) => live && setStatus(current))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [reloads])
  // A completed check can download the module Word was waiting for, so a mounted screen follows it.
  useEffect(() => window.hub.library.onChecked(refresh), [refresh])

  return { status, refresh }
}

/** Reads which providers are signed in and the chosen model, once per mount. */
export function useProviderState(): ProviderState | undefined {
  const [state, setState] = useState<ProviderState | undefined>()

  useEffect(() => {
    let live = true
    void Promise.all([window.hub.provider.list(), window.hub.provider.getModel()]).then(
      ([providers, model]) =>
        live &&
        setState({
          connected: providers.filter((p) => p.configured && !p.authError),
          expired: providers.filter((p) => p.configured && p.authError),
          model
        })
    )
    return () => {
      live = false
    }
  }, [])

  return state
}

/** True once a model is chosen and its provider's credential works: the workflows refuse to run without one. */
export function providerReady(state: ProviderState | undefined): boolean {
  const model = state?.model
  return Boolean(model && state.connected.some((p) => p.id === model.provider))
}

/** The signed-in provider to sign in to again: the chosen model's, or the only kind left. */
export function expiredProvider(state: ProviderState): ProviderSummary | undefined {
  const ofModel = state.expired.find((p) => p.id === state.model?.provider)
  return ofModel ?? (state.connected.length ? undefined : state.expired[0])
}

/** True once Windows trusts the hub certificate and Word lists the add-in. */
export function wordReady(status: WordStatus | undefined): boolean {
  return Boolean(status?.caTrusted && status.addinRegistered)
}

/** The Library, read again after each catalog check and whenever `refresh` is called. */
export function useLibrary(): { library: Library | undefined; refresh: () => void } {
  const [library, setLibrary] = useState<Library | undefined>()
  const [reloads, setReloads] = useState(0)
  const refresh = useCallback(() => setReloads((n) => n + 1), [])

  useEffect(() => {
    let live = true
    void window.hub.library
      .list()
      .then((current) => live && setLibrary(current))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [reloads])
  useEffect(() => window.hub.library.onChecked(refresh), [refresh])

  return { library, refresh }
}

/** The catalog module this Word needs, as the main process reports it; the normal one until it says otherwise. */
export function wordModuleId(status: WordStatus | undefined): string {
  return status?.moduleId ?? WORD_MODULE_ID
}

/** The Word module `id` in the Library, if the last catalog check listed it. */
export function wordModule(
  library: Library | undefined,
  id: string = WORD_MODULE_ID
): LibraryComponent | undefined {
  return library?.components.find((component) => component.id === id)
}

/** Whether a component is on this computer: installed, or on its way. */
export function onThisComputer({ installed, requested }: LibraryComponent): boolean {
  return installed !== null || requested
}

/**
 * Whether a component is a Word module: the one for this Word or another. The two the hub ships are known by id,
 * since `worksWith` comes from the catalog and is missing until one is read; any other says it by `worksWith`.
 */
export function isWordModule({ id, worksWith }: LibraryComponent): boolean {
  return id === WORD_MODULE_ID || id === LEGACY_WORD_MODULE_ID || worksWith !== undefined
}

/** The message to show for a rejected action. */
export function errorMessage(reason: unknown): string {
  return withoutIpcPrefix(reason instanceof Error ? reason.message : String(reason))
}
