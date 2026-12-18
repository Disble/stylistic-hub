// Which modules the backend serves at `/m/<id>/`, and the rollback when a module version fails
// (odd/tasks/module-library.md S3, S7): the current version of each installed office-addin module, else
// `--module <id>=<dir>` in development, reach the backend through `STYLISTIC_MODULES`. After a version switch
// the stable `components/<id>/manifest.xml` is written from it and the module must answer its health check, or
// it is marked bad and goes back to the previous version, as server-switch.ts does for the server.
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pointAtHub } from '../../shared/hub-origin'
import { componentSchema } from '../../shared/signing/documents'
import type { UpdateEngine } from '../updates/engine'
import type { WordCandidate } from '../word-integration/word-integration.types'
import { writeWordTrigger } from '../word-trigger'
import { MODULE_SCOPES, PLUGIN_KIND } from './module-switch.constants'
import { isWordModule } from '../word-integration/word-integration.helpers'
import {
  declaredVersion,
  pluginVersion,
  servable,
  servedVersion,
  stableManifest
} from './module-switch.helpers'
import type { ModuleBackend, ModulePlugins, ModuleSet } from './module-switch.types'

/**
 * Every `--module <id>=<dir>` an unpackaged hub was started with, as absolute directories (development only,
 * D12). A value without `=`, with no directory or with an invalid component id is ignored.
 */
export function moduleDirFlags(argv: readonly string[], packaged: boolean): Record<string, string> {
  const modules: Record<string, string> = {}
  if (packaged) return modules
  argv.forEach((arg, index) => {
    const value = arg === '--module' ? (argv[index + 1] ?? '') : ''
    const at = value.indexOf('=')
    const id = value.slice(0, at)
    const dir = value.slice(at + 1)
    if (at > 0 && dir && componentSchema.shape.id.safeParse(id).success) modules[id] = resolve(dir)
  })
  return modules
}

/**
 * The trigger document Word is shown for module `id`, beside its stable manifest: the loader reads the add-in's
 * names from the manifest next to its document (resources/word/word-session.ps1).
 */
export function wordTriggerOf(componentsRoot: string, id: string): string {
  return join(componentsRoot, id, 'Stylistic.docx')
}

/** Serves the installed modules and rolls a failing module version back. */
export function createModuleSwitch({
  engine,
  componentsRoot,
  devModules,
  backend,
  restartAllowed,
  healthy,
  serverHealthy,
  servesModules,
  onChange,
  report,
  wordTrigger,
  plugins,
  log = console.warn
}: {
  engine: Pick<UpdateEngine, 'readState' | 'markBad' | 'setCurrent'>
  componentsRoot: string
  /** `--module <id>=<dir>`: served with every scope in place of an installed version, with no health check. */
  devModules: Record<string, string>
  backend: ModuleBackend
  /** False while the server switch rolls back: it starts the backend itself, with the modules set here. */
  restartAllowed: () => boolean
  /**
   * The bundled trigger Word's trigger documents are written from: each switch of a module that corrects style
   * in Word (by what it declares, `isWordModule`) rewrites `wordTriggerOf(componentsRoot, id)` to refer to the
   * `<Id>` and version now registered. Word loads the one of the module its build gets (app.ts).
   */
  wordTrigger?: { template: string }
  /**
   * The Obsidian vault installer: an `obsidian-plugin` module is granted its scopes like a served one but is never
   * served nor registered in Word; its vaults get its files when its version changes (and at start) and lose it
   * when it is uninstalled.
   */
  plugins?: ModulePlugins
  /** Waits for module `id`'s manifest and task pane at `/m/<id>/`: true when both answered 200 in time. */
  healthy: (id: string) => Promise<boolean>
  /** Waits for the server's own health check; a module gets no verdict while the server is down. */
  serverHealthy: () => Promise<boolean>
  /** Whether the running server serves modules (`GET /api/v1/modules` is not 404): an older one ignores them. */
  servesModules: () => Promise<boolean>
  /** Told when the served modules Word should register changed: a module passed its check or left the set. */
  onChange: () => void
  /** Why a module version was rolled back, for the Server screen. */
  report: (message: string) => void
  log?: (message: string) => void
}) {
  /** The value last given to the backend; undefined until `start`. */
  let served: string | undefined
  let started = false
  /** The installed version served per module id, excluding `--module` overrides. */
  let versions = new Map<string, string>()
  /** The installed `obsidian-plugin` modules served now: their directory and version. */
  let pluginVersions = new Map<string, { dir: string; version: string }>()
  /** Every Obsidian plugin module this session saw installed, until it is uninstalled (a failed version keeps it). */
  const pluginIds = new Set<string>()
  /** Bumped per module on every switch, so a late health result of an older version is ignored. */
  const generations = new Map<string, number>()
  /** The tail of the chain of `apply` calls: a refresh and a rollback never compute the set at the same time. */
  let queue: Promise<unknown> = Promise.resolve()

  /** The current, not bad version of each installed component that no `--module` override replaces. */
  const currentVersions = (components: Record<string, { current: string | null; bad: string[] }>) =>
    Object.entries(components).flatMap(([id, { current, bad }]) =>
      current && !bad.includes(current) && !devModules[id] ? [[id, current] as const] : []
    )

  /** Adds the servable `--module` overrides to `modules`, with every scope and no health check. */
  const addDevModules = (modules: ModuleSet): void => {
    for (const [id, dir] of Object.entries(devModules)) {
      if (servable(dir)) modules[id] = { dir, scopes: [...MODULE_SCOPES] }
      else log(`--module ${id}: ${dir} has no manifest.xml with a <Version>, so it is not served`)
    }
  }

  /** The served set for the current state: current, not bad, servable versions, then the `--module` overrides. */
  const resolveModules = async () => {
    const state = await engine.readState().catch((error: unknown) => {
      log(`cannot read the update state: ${String(error)}`)
      return undefined
    })
    // Unknown when the state cannot be read: a failed read says nothing about what was uninstalled.
    const known = state && new Set(Object.keys(state.components))
    const resolved = await Promise.all(
      currentVersions(state?.components ?? {}).map(async ([id, version]) => ({
        id,
        version,
        served: await servedVersion(componentsRoot, id, version),
        plugin: await pluginVersion(componentsRoot, id, version)
      }))
    )
    const modules: ModuleSet = {}
    const installed = new Map<string, string>()
    const installedPlugins = new Map<string, { dir: string; version: string }>()
    for (const { id, version, served, plugin } of resolved) {
      if (plugin) {
        modules[id] = { ...plugin, kind: PLUGIN_KIND }
        installedPlugins.set(id, { dir: plugin.dir, version })
      }
      if (!served) continue
      modules[id] = served
      installed.set(id, version)
    }
    addDevModules(modules)
    return { modules, installed, plugins: installedPlugins, known }
  }

  /** Waits for the health check of `id` at `version`, whose stable manifest is written; `run` is its generation. */
  const check = async (id: string, version: string, run: number): Promise<void> => {
    if (!(await serverHealthy())) {
      log(`module ${id} ${version}: the server is not healthy, so its health check gives no verdict`)
      return
    }
    // A server older than module serving would fail every module's check and wrongly mark it bad.
    if (!(await servesModules())) {
      report(
        `The running server does not serve modules yet, so ${id} ${version} waits for a server that does.`
      )
      return
    }
    const ok = await healthy(id)
    if (run !== generations.get(id)) return
    if (ok) onChange()
    else await rollBack(id, version)
  }

  /** Gives the backend `modules` when they differ from what it serves, restarting it when `restart` allows. */
  const setBackend = (modules: ModuleSet, restart: boolean) => {
    const value = Object.keys(modules).length > 0 ? JSON.stringify(modules) : undefined
    if (started && value === served) return
    backend.setModules(value)
    if (started && restart && restartAllowed()) backend.restart()
    served = value
    started = true
  }

  /**
   * Rewrites the trigger of `id` for its registered `manifest`. When it cannot, the trigger it had stays: the
   * registered version may not have changed, and with no trigger at all Word is shown the bundled one (app.ts).
   */
  const writeTrigger = (id: string, version: string, manifest: string | undefined, template: string) => {
    try {
      if (manifest === undefined) throw new Error('its stable manifest was not written')
      writeWordTrigger(template, manifest, wordTriggerOf(componentsRoot, id))
    } catch (error) {
      log(
        `module ${id} ${version}: cannot write its Word trigger, so Word keeps the one it had: ${String(error)}`
      )
    }
  }

  /** Writes the stable manifest of `id` from `version`, then starts its health check (in an object, not awaited). */
  const switchTo = async (id: string, version: string): Promise<{ check: Promise<void> }> => {
    // A newer switch, or the module leaving and coming back, makes any older check late.
    const run = (generations.get(id) ?? 0) + 1
    generations.set(id, run)
    // A module published for the former hub origin is registered at the current one; its signed copy is untouched.
    const manifest = await readFile(join(componentsRoot, id, version, 'manifest.xml'), 'utf8')
      .then(async (signed) => {
        const pointed = pointAtHub(signed)
        await writeFile(stableManifest(componentsRoot, id), pointed)
        return pointed
      })
      .catch((error: unknown) => {
        log(`module ${id} ${version}: cannot write its stable manifest: ${String(error)}`)
        return undefined
      })
    if (wordTrigger) {
      const declared = await declaredVersion(componentsRoot, id, version)
      if (declared && isWordModule(declared)) writeTrigger(id, version, manifest, wordTrigger.template)
    }
    return {
      check: check(id, version, run).catch((error: unknown) =>
        log(`module ${id} ${version}: ${String(error)}`)
      )
    }
  }

  /**
   * Tells the vault installer which Obsidian plugin modules have a new current version (all of them at start), and
   * which were uninstalled: one that only stopped being served (a failed version) is still installed in its vaults,
   * and nothing is removed while the state cannot be read (`known` is undefined).
   */
  const syncPlugins = async (
    now: Map<string, { dir: string; version: string }>,
    known: Set<string> | undefined
  ): Promise<void> => {
    const before = pluginVersions
    pluginVersions = now
    if (!plugins) return
    const run = async (id: string, act: (id: string) => Promise<unknown>) =>
      act(id).catch((error: unknown) => log(`obsidian module ${id}: ${String(error)}`))
    for (const [id, { version }] of now) {
      if (before.get(id)?.version !== version) await run(id, (id) => plugins.sync(id))
    }
    for (const id of now.keys()) pluginIds.add(id)
    if (!known) return
    for (const id of pluginIds) {
      if (known.has(id)) continue
      pluginIds.delete(id)
      await run(id, (id) => plugins.remove(id))
    }
  }

  /**
   * Gives the backend the resolved set, then writes the stable manifests of the modules whose version changed;
   * resolves to their health checks.
   */
  const apply = (restart: boolean): Promise<Promise<void>[]> => {
    const next = queue.then(async () => {
      const { modules, installed, plugins: installedPlugins, known } = await resolveModules()
      setBackend(modules, restart)
      await syncPlugins(installedPlugins, known)
      const before = versions
      versions = installed
      const left = [...before.keys()].filter((id) => !installed.has(id))
      // A module that left the set makes its pending check late: its verdict would recreate the state entry.
      for (const id of left) generations.set(id, (generations.get(id) ?? 0) + 1)
      if (left.length > 0) onChange()
      const switched = [...installed].filter(([id, version]) => before.get(id) !== version)
      const checks = await Promise.all(switched.map(([id, version]) => switchTo(id, version)))
      return checks.map(({ check }) => check)
    })
    queue = next.catch(() => undefined)
    return next
  }

  /** Marks `failed` bad and goes back to the previous version, or stops serving the module when there is none. */
  const rollBack = async (id: string, failed: string): Promise<void> => {
    const what = `Module ${id} ${failed} failed its health check`
    try {
      // Another version became current, or the module was uninstalled: a verdict would blame or reinstall it.
      if ((await engine.readState()).components[id]?.current !== failed) return
      await engine.markBad(id, failed, 'health_check_failed')
      const module = (await engine.readState()).components[id]
      const previous = module?.previous
      if (previous && !module.bad.includes(previous)) {
        await engine.setCurrent(id, previous)
        report(`${what}; the hub went back to ${previous}.`)
      } else {
        report(`${what}; no earlier version is installed, so it is not served.`)
      }
    } catch (error) {
      log(`module rollback failed: ${String(error)}`)
      report(`${what}; the rollback failed: ${String(error)}`)
    }
    // The bad version is no longer resolved: the previous one is served, or none.
    await Promise.all(await apply(true))
  }

  return {
    /** Gives the backend the modules to serve before its first start; the health checks run in the background. */
    async start(): Promise<void> {
      await apply(false)
    },
    /** After a catalog check (or an install or uninstall): restarts the backend when the served set changed. */
    async refresh(): Promise<void> {
      if (started) await apply(true)
    },
    /** The stable manifests of the installed modules served now, for Word's registration (S4). */
    manifests: (): string[] => [...versions.keys()].map((id) => stableManifest(componentsRoot, id)),
    /** What each installed module served now declares, for choosing the module Word gets; unreadable ones are left out. */
    declarations: async (): Promise<WordCandidate[]> =>
      (
        await Promise.all([...versions].map(([id, version]) => declaredVersion(componentsRoot, id, version)))
      ).filter((declared) => declared !== undefined),
    /** The directory and version of the installed Obsidian plugin module `id` served now; undefined when it is none. */
    plugin: (id: string): { dir: string; version: string } | undefined => pluginVersions.get(id),
    /** The stable manifest of module `id`. */
    manifestOf: (id: string): string => stableManifest(componentsRoot, id)
  }
}
