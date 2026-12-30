import { createElement, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '../../../src/renderer/App'
import type { LanguageToolStatus } from '../../../src/shared/bridge'
import { fakeHub } from '../../../src/renderer/fake-hub'
import { createPipelineService } from '../../../src/backend/pipeline/pipeline-service'
import {
  GLOBAL_MODEL,
  INSTRUCTIONS,
  LANGUAGE_TOOL_RETRY_MS,
  LANGUAGE_TOOL_SCENES,
  LIBRARY_CHECK_MS,
  LIBRARY_SCENES,
  MIXED_SETTINGS,
  MODELS,
  PREVIEW_PROFILE,
  PROVIDERS,
  REAL_GLOBAL_MODEL,
  REAL_MODEL_LIST,
  REAL_PROVIDERS,
  REFUSED_ROLLBACK,
  RUNNING_ANALYSIS
} from './preview.constants'
import { analysisPreview } from './preview.analysis'
import { EXPLORE_ENTRIES, explorePreview } from './preview.explore'
import {
  experimentsPreview,
  FIRST,
  SCENE_PATHS,
  sceneOf,
  START_PATHS,
  START_SCENES
} from './preview.experiments'
import { metricsPreview } from './preview.metrics'

/** The Settings Exa key state of `exa=empty|saved`: invented save and remove, never a key. */
function exaKeyScene(scene: string) {
  let saved = scene === 'saved'
  return {
    saved: async () => saved,
    save: async () => {
      saved = true
    },
    remove: async () => {
      saved = false
    }
  }
}

/** A deep copy that keeps only what crosses the bridge, like the real IPC does. */
export function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** Waits up to five seconds for an element, then clicks it; marks the page title when it never appears. */
export async function click(find: () => Element | undefined | null): Promise<void> {
  for (let i = 0; i < 100; i++) {
    const el = find()
    if (el) {
      ;(el as HTMLElement).click()
      return
    }
    await new Promise((r) => setTimeout(r, 50))
  }
  document.title = 'MISSING ' + find.toString()
}

/** Finds the first element matching `selector` whose text contains `text`. */
export function byText(selector: string, text: string): () => Element | undefined {
  return () => [...document.querySelectorAll(selector)].find((e) => e.textContent?.includes(text))
}

/** Types `value` into the input matching `selector` the way a controlled field takes it; marks the page title when it never appears. */
export async function fill(selector: string, value: string): Promise<void> {
  for (let i = 0; i < 100; i++) {
    const input = document.querySelector(selector) as HTMLInputElement | null
    if (input) {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, value)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    await new Promise((r) => setTimeout(r, 50))
  }
  document.title = 'MISSING ' + selector
}

/** The time link of the first row of an Explore table: a button written as a day and a time, which the header's buttons are not. */
function firstRowTime(): Element | undefined {
  return [...document.querySelectorAll('table button')].find((button) =>
    /^[A-Z][a-z]{2} \d+, \d{2}:\d{2}$/.test(button.textContent ?? '')
  )
}

/** The spelling and grammar side of `lt=<state>`; its retry shows the download for a moment, then finishes. */
export function languageToolScene(
  scene: string | null
): NonNullable<Parameters<typeof fakeHub>[0]['languageTool']> {
  let status: LanguageToolStatus = LANGUAGE_TOOL_SCENES[scene ?? 'ready'] ?? { state: 'ready' }
  const listeners = new Set<(status: LanguageToolStatus) => void>()
  const set = (next: LanguageToolStatus) => {
    status = next
    listeners.forEach((listener) => listener(next))
  }
  return {
    status: async () => status,
    retry: async () => {
      set(LANGUAGE_TOOL_SCENES.downloading!)
      setTimeout(() => set({ state: 'ready' }), LANGUAGE_TOOL_RETRY_MS)
      return status
    },
    onStatus: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
}

/** The Library of `library=<state>`; its check runs for a moment, then ends as that state says. */
export function libraryScene(scene: string | null): NonNullable<Parameters<typeof fakeHub>[0]['library']> {
  const library = LIBRARY_SCENES[scene ?? 'current'] ?? LIBRARY_SCENES.current!
  let checking = false
  let checked: () => void = () => undefined
  return {
    list: async () => ({ ...library, checking }),
    check: async () => {
      checking = true
      setTimeout(() => {
        checking = false
        checked()
      }, LIBRARY_CHECK_MS)
    },
    onChecked: (listener) => {
      checked = listener
      return () => undefined
    }
  }
}

/** Mounts the app over a fake hub whose workflow side runs the real pipeline service on in-memory settings. */
export function mountPreview(): void {
  const params = new URLSearchParams(location.search)
  const scene = params.get('scene')
  const signedOut = scene === 'signed-out'
  const real = params.get('real') === '1'
  const providers = signedOut
    ? PROVIDERS.map((provider) => ({ ...provider, configured: false }))
    : real
      ? REAL_PROVIDERS
      : PROVIDERS
  const models = signedOut ? [] : real ? REAL_MODEL_LIST : MODELS
  const global = signedOut ? null : real ? REAL_GLOBAL_MODEL : GLOBAL_MODEL
  const settings: Record<string, Record<string, unknown>> = signedOut || real || params.get('mix') === 'none'
    ? {}
    : structuredClone(MIXED_SETTINGS)
  let fast = false
  let instructions: string | null = INSTRUCTIONS
  const service = createPipelineService({
    settings: {
      all: () => structuredClone(settings),
      set: (step, option, value) => {
        ;(settings[step] ??= {})[option] = value
      },
      delete: (step, option) => {
        delete settings[step]?.[option]
      },
      deleteModels: () => {
        for (const s of Object.values(settings)) delete s.model
      }
    },
    preferences: {
      getCorrectionInstructions: () => instructions,
      setCorrectionInstructions: (v) => (instructions = v),
      getFastMode: () => fast,
      setFastMode: (v) => (fast = v)
    },
    effectiveModel: (chosen) => Promise.resolve(chosen ?? global)
  })

  const exa = params.get('exa')
  const metrics = metricsPreview()
  // `exp=<scene>` shows the Experiments screens: the developer switch on and invented experiments.
  const experiments = sceneOf(params.get('exp') ?? null)
  const shown = experiments && experimentsPreview(experiments)
  const chat = params.get('chat') === '1'
  const documents = chat
    ? [PREVIEW_PROFILE, { ...PREVIEW_PROFILE, id: 'preview-story', title: 'The Last Train' }]
    : [PREVIEW_PROFILE]
  window.hub = fakeHub({
    ...(shown && { developer: shown.developer, experiments: shown.experiments }),
    ...(scene === 'rollback-refused' && { server: { status: async () => REFUSED_ROLLBACK } }),
    ...(scene === 'profile' && {
      profiles: {
        list: async () => documents,
        get: async (id) => documents.find((item) => item.id === id) ?? PREVIEW_PROFILE,
        ...(chat && {
          propose: async (_id, markdown, _request, options) => {
            options?.onProgress?.({ type: 'stage', stage: 'writing' })
            await new Promise((resolve) => setTimeout(resolve, 2500))
            return { markdown, summary: 'The dialogue rule already covers this.' }
          }
        })
      }
    }),
    provider: {
      list: () => Promise.resolve(providers),
      listModels: () => Promise.resolve(models),
      getModel: () => Promise.resolve(models[0]),
      getFastMode: () => Promise.resolve({ enabled: false, supported: true, model: global })
    },
    pipeline: {
      get: async () =>
        scene === 'wait'
          ? new Promise<never>(() => undefined)
          : scene === 'old'
            ? undefined
            : plain(await service.view()),
      setOption: async (step, option, value) => plain(await service.setOption(step, option, value)) as never,
      useModelEverywhere: async () => plain(await service.clearModels())
    },
    languageTool: languageToolScene(params.get('lt')),
    ...(exa && { exaKey: exaKeyScene(exa) }),
    // voice=preparing: the model is downloaded and its first load never ends.
    voice: params.get('voice') === 'preparing' ? { prepare: () => new Promise(() => undefined) } : {},
    library: libraryScene(params.get('library')),
    analyses: {
      running: async () => (scene === 'running' ? [RUNNING_ANALYSIS] : [])
    },
    observability: {
      ...metrics,
      ...explorePreview(metrics.totals),
      ...analysisPreview(),
      ...(shown && { analysis: shown.analysis }),
      ...(shown?.analyses && { analyses: shown.analyses })
    }
  })

  const obsidian = params.get('obsidian')
  if (obsidian) {
    const listBase = window.hub.library.list
    window.hub.library.list = async () => {
      const library = await listBase()
      return {
        ...library,
        components: [
          ...library.components,
          {
            id: 'stylistic-obsidian',
            kind: 'module',
            installed: obsidian === 'off' ? null : '0.1.0',
            requested: false,
            channel: 'stable',
            available: '0.1.0',
            offers: { stable: '0.1.0', beta: '0.1.0' },
            history: []
          }
        ]
      }
    }
    const novel = 'C:\\Users\\Ana\\Documents\\Novel'
    const stories = 'C:\\Users\\Ana\\Documents\\Short stories'
    const seeds: Record<string, { path: string; installed: boolean; missing?: true }[]> = {
      off: [],
      vaults: [
        { path: novel, installed: false },
        { path: stories, installed: true }
      ],
      none: [],
      gone: [
        { path: novel, installed: true },
        { path: 'D:\\Writing\\Old drafts', installed: true, missing: true }
      ]
    }
    let vaults = seeds[obsidian] ?? []
    window.hub.obsidian = {
      vaults: async () => structuredClone(vaults),
      install: async (_id, path) => {
        vaults = vaults.map((v) => (v.path === path ? { ...v, installed: true } : v))
      },
      remove: async (_id, path) => {
        vaults = vaults.flatMap((v) =>
          v.path !== path ? [v] : v.missing ? [] : [{ ...v, installed: false }]
        )
      }
    }
  }

  createRoot(document.getElementById('root')!).render(createElement(StrictMode, null, createElement(App)))

  void (async () => {
    // The analysis detail is reached as the author reaches it: Explore on the analyses, then a row's time.
    const opened = params.get('analysis') !== null
    const entry = EXPLORE_ENTRIES[opened ? 'analyses' : (params.get('explore') ?? '')]
    const starting = experiments !== undefined && START_SCENES.includes(experiments)
    const tab =
      params.get('tab') ??
      (starting ? 'Datasets' : experiments ? 'Experiments' : entry ? 'Metrics' : scene ? 'Workflow' : null)
    if (tab) await click(byText('[role=tab]', tab))
    if (experiments && experiments !== 'list') await click(byText('table button', 'Open'))
    if (starting && experiments) {
      for (const [selector, text] of START_PATHS[experiments] || []) await click(byText(selector, text))
      // The dialog names the experiment as the user typed it; the Start button, enabled by that name, opens it.
      if (experiments === 'start-dialog' || experiments === 'started')
        await fill('[role=dialog] input', FIRST.name)
      if (experiments === 'started') await click(byText('[role=dialog] button', 'Start'))
    } else {
      for (const [selector, text] of (experiments && SCENE_PATHS[experiments]) || [])
        await click(byText(selector, text))
    }
    if (entry?.split) await click(byText('[role=tab]', entry.split))
    if (entry) await click(byText('button', entry.row))
    if (opened) await click(firstRowTime)
    const step = params.get('step')
    if (step) await click(byText('button', step))
    const view = params.get('view')
    if (view) await click(byText('[role=tab]', view))
    const card = params.get('card')
    if (card) await click(byText('button', card))
    if (params.get('edit')) await click(byText('button', 'Change for this step'))
    const pick = params.get('pick')
    if (pick) {
      await click(() => document.querySelector('[role=combobox]'))
      await click(byText('[role=option]', pick))
    }
  })()
}
