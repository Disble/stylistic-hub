import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createModuleSwitch } from './module-switch'
import { ADDON_PUBLISHER, makeRelease, makeWorld, type World } from '../updates/__tests__/test-fixtures'

/** The Office module the tests install. */
const WORD_ID = 'word-addin'
/** The Obsidian plugin module the tests install. */
const PLUGIN_ID = 'stylistic-obsidian'

/** The current test's world, with an empty components directory. */
let world: World
/** The catalog serial, which only grows. */
let serial = 0
/** The releases published so far, which the catalog keeps listing. */
const releases: Awaited<ReturnType<typeof makeRelease>>[] = []

beforeEach(async () => {
  world = await makeWorld()
  serial = 0
  releases.length = 0
})

afterEach(async () => {
  await rm(join(world.root, '..'), { recursive: true, force: true })
})

/** Publishes `id` at `version` with `kind`, `requires` and `items`, and lets the engine install it. */
async function publish(
  id: string,
  kind: string,
  version: string,
  requires: Record<string, unknown>,
  items: { name: string; data: string }[]
) {
  const release = await makeRelease(
    { id, kind, publisher: ADDON_PUBLISHER, version, requires, items },
    world.addonKey
  )
  await world.engine.requestInstall(id)
  serial += 1
  releases.push(release)
  world.publish({ releases, serial })
  const report = await world.engine.runCheck()
  expect(report.installs).toEqual([{ id, version, outcome: { status: 'installed' } }])
}

/** Installs the Word module at 1.0.0. */
const installWord = () =>
  publish(WORD_ID, 'office-addin', '1.0.0', { scopes: ['status', 'documents'] }, [
    { name: 'manifest.xml', data: '<OfficeApp><Id>x</Id><Version>1.0.0.0</Version></OfficeApp>' },
    { name: 'taskpane.html', data: '<html><head></head></html>' }
  ])

/** Installs the Obsidian plugin module at `version`; it declares one known scope and one unknown. */
const installPlugin = (version: string) =>
  publish(PLUGIN_ID, 'obsidian-plugin', version, { scopes: ['status', 'bogus'] }, [
    { name: 'manifest.json', data: JSON.stringify({ id: PLUGIN_ID, version }) },
    { name: 'main.js', data: 'module.exports = {}' },
    { name: 'styles.css', data: '' }
  ])

/** A switch over the world's engine with a fake backend; `plugins` is the vault installer. */
function makeSwitch(plugins?: {
  sync: (id: string) => Promise<unknown>
  remove: (id: string) => Promise<unknown>
}) {
  const backend = { setModules: vi.fn<(value: string | undefined) => void>(), restart: vi.fn() }
  const healthCheck = vi.fn<(id: string) => Promise<boolean>>(async () => true)
  const onChange = vi.fn()
  const log = vi.fn<(message: string) => void>()
  const moduleSwitch = createModuleSwitch({
    engine: world.engine,
    componentsRoot: world.root,
    devModules: {},
    backend,
    restartAllowed: () => true,
    healthy: healthCheck,
    serverHealthy: async () => true,
    servesModules: async () => true,
    onChange,
    report: vi.fn(),
    log,
    ...(plugins ? { plugins } : {})
  })
  /** The modules the backend was last given, parsed. */
  const served = () => JSON.parse(backend.setModules.mock.calls.at(-1)?.[0] ?? 'null') as unknown
  return { moduleSwitch, served, healthCheck, onChange, log }
}

/** A vault installer that records what it was asked. */
const fakePlugins = () => ({ sync: vi.fn(async () => undefined), remove: vi.fn(async () => undefined) })

describe('an obsidian-plugin module', () => {
  it('is granted its known scopes with its kind, never registered in Word nor health-checked, while a Word module stays as it is', async () => {
    await installWord()
    await installPlugin('0.1.0')
    const { moduleSwitch, served, healthCheck, onChange } = makeSwitch()

    await moduleSwitch.start()

    expect(served()).toEqual({
      [WORD_ID]: { dir: join(world.root, WORD_ID, '1.0.0'), scopes: ['status', 'documents'] },
      [PLUGIN_ID]: {
        dir: join(world.root, PLUGIN_ID, '0.1.0'),
        scopes: ['status'],
        kind: 'obsidian-plugin'
      }
    })
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    expect(healthCheck).toHaveBeenCalledExactlyOnceWith(WORD_ID)
    expect(moduleSwitch.manifests()).toEqual([join(world.root, WORD_ID, 'manifest.xml')])
    expect(existsSync(join(world.root, PLUGIN_ID, 'manifest.xml'))).toBe(false)
    expect(moduleSwitch.plugin(PLUGIN_ID)).toEqual({
      dir: join(world.root, PLUGIN_ID, '0.1.0'),
      version: '0.1.0'
    })
    expect(moduleSwitch.plugin(WORD_ID)).toBeUndefined()
  })

  it('has its vaults synced at start and after each new version, and not when nothing changed', async () => {
    await installPlugin('0.1.0')
    const plugins = fakePlugins()
    const { moduleSwitch } = makeSwitch(plugins)

    await moduleSwitch.start()
    expect(plugins.sync).toHaveBeenCalledExactlyOnceWith(PLUGIN_ID)
    await moduleSwitch.refresh()
    expect(plugins.sync).toHaveBeenCalledTimes(1)
    await installPlugin('0.2.0')
    await moduleSwitch.refresh()

    expect(plugins.sync).toHaveBeenCalledTimes(2)
    expect(plugins.remove).not.toHaveBeenCalled()
  })

  it('is removed from its vaults when it is uninstalled, but not when it only stops being served', async () => {
    await installPlugin('0.1.0')
    const plugins = fakePlugins()
    const { moduleSwitch } = makeSwitch(plugins)
    await moduleSwitch.start()

    await world.engine.markBad(PLUGIN_ID, '0.1.0', 'health_check_failed')
    await moduleSwitch.refresh()
    expect(plugins.remove).not.toHaveBeenCalled()

    await world.engine.uninstall(PLUGIN_ID)
    await moduleSwitch.refresh()

    expect(plugins.remove).toHaveBeenCalledExactlyOnceWith(PLUGIN_ID)
  })

  it('stays in its vaults when the update state cannot be read', async () => {
    await installPlugin('0.1.0')
    const plugins = fakePlugins()
    const { moduleSwitch, log } = makeSwitch(plugins)
    await moduleSwitch.start()

    const readState = vi.spyOn(world.engine, 'readState').mockRejectedValueOnce(new Error('locked'))
    await moduleSwitch.refresh()
    readState.mockRestore()

    expect(log).toHaveBeenCalledWith('cannot read the update state: Error: locked')
    expect(plugins.remove).not.toHaveBeenCalled()

    await world.engine.uninstall(PLUGIN_ID)
    await moduleSwitch.refresh()
    expect(plugins.remove).toHaveBeenCalledExactlyOnceWith(PLUGIN_ID)
  })

  it('says why a failing vault sync does not stop the switch', async () => {
    await installPlugin('0.1.0')
    const plugins = { ...fakePlugins(), sync: vi.fn(async () => Promise.reject(new Error('disk full'))) }
    const { moduleSwitch, log } = makeSwitch(plugins)

    await moduleSwitch.start()

    expect(log).toHaveBeenCalledWith(`obsidian module ${PLUGIN_ID}: Error: disk full`)
  })
})
