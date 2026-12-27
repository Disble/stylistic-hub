import { execFile } from 'node:child_process'
import { X509Certificate } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { sep } from 'node:path'
import type { WordStatus } from '../../shared/bridge'
import { WORD_MODULE_ID } from '../../shared/bridge'
import { DEVELOPER_KEY, WORD_COMMAND_TIMEOUT_MS, WORD_VERSION_SCRIPT } from './word-integration.constants'
import {
  changedSinceRegistered,
  hashFileOf,
  hashOf,
  installedMisfit,
  rangeWords,
  wordModuleFor
} from './word-integration.helpers'
import type { Listed, WordIntegrationOptions } from './word-integration.types'

/** Runs a command with `execFile`, so no shell parses the paths. */
export function execute(command: string, args: string[]): Promise<{ code: number; stdout: string }> {
  // Only importing the CA can open a Windows confirmation dialog that the writer needs time to answer.
  const confirmsTrust =
    command === 'certutil' && args[0] === '-user' && args[1] === '-addstore' && args[2] === 'Root'
  const timeout = confirmsTrust ? 0 : WORD_COMMAND_TIMEOUT_MS
  return new Promise((resolve, reject) => {
    execFile(command, args, { windowsHide: true, timeout }, (error, stdout) => {
      // Don't mistake a timed-out read of the registry for an empty list of registered add-ins.
      if (timeout > 0 && error?.killed) reject(new Error(`Timed out while running ${command} for Word`))
      else resolve({ code: error ? Number(error.code ?? 1) || 1 : 0, stdout })
    })
  })
}

/**
 * Adds Stylistic to Word for this Windows user: trusts the hub's CA in the user's Root store
 * (Windows asks the user to confirm) and sideloads the manifest the way Office's own dev tools do.
 * Custom code: office-addin-dev-settings writes the same registry value but brings Teams publishing,
 * prompts and usage telemetry along, so the hub calls Windows' `certutil` and `reg` directly.
 * Only downloaded modules are registered, from their stable manifests: the installer carries no add-in
 * (odd/tasks/catalog-only-word.md S1), so a registration that names the legacy bundled path is stale
 * once that file is gone and is removed, never re-registered (S1, S3).
 */
export function createWordIntegration({
  run = execute,
  caFile,
  manifestFile,
  moduleManifests = () => [],
  manifestOf,
  wordModules = async () => [],
  componentsRoot
}: WordIntegrationOptions) {
  /** The build of this Word, read once per process for the status and again by each `connect`. */
  let word: { build: string | undefined } | undefined
  let reading: Promise<void> | undefined
  const readBuild = async () => {
    word = { build: await wordBuild() }
  }
  const knownBuild = async () => {
    if (!word)
      await (reading ??= readBuild().finally(() => {
        reading = undefined
      }))
  }
  /** The module this Word gets, by what the known modules declare; the default until `choose` ran. */
  let chosen = WORD_MODULE_ID
  /** Which Word the chosen module works with, in words and in builds; undefined when it declares none. */
  let chosenRange: ReturnType<typeof rangeWords>
  /** The installed Word module this Word cannot use, while the module it gets is not installed. */
  let misfit: string | undefined
  const moduleId = () => chosen
  /** Decides `chosen` for the build read, from the modules known now; a source that cannot be read adds none. */
  const choose = async () => {
    const modules = await wordModules().catch(() => [])
    chosen = wordModuleFor(word?.build, modules)
    const declared = modules.find(({ id }) => id === chosen)
    chosenRange = declared && rangeWords(declared)
    const installed = (id: string) => manifestOf !== undefined && served().includes(manifestOf(id))
    misfit = installed(chosen) ? undefined : installedMisfit(word?.build, modules, installed)
  }
  const served = () => moduleManifests().filter((file) => existsSync(file))
  /** What Word should load: the stable manifest of the module this Word gets, when it is served. */
  const targets = () => served().filter((file) => !manifestOf || file === manifestOf(chosen))
  /** Every manifest Stylistic may be registered with: those of `list`, then the bundled one. */
  const known = (list = targets()) => [
    ...new Set([...list, ...(existsSync(manifestFile) ? [manifestFile] : [])])
  ]
  const available = () => existsSync(caFile) && targets().length > 0
  const thumbprint = () => new X509Certificate(readFileSync(caFile)).fingerprint.replaceAll(':', '')
  const manifestValue = (file: string, tag: string) =>
    new RegExp(`<${tag}>([^<]+)</${tag}>`).exec(readFileSync(file, 'utf8'))?.[1]
  const addinId = (file: string) => {
    const id = manifestValue(file, 'Id')
    if (!id) throw new Error(`The add-in manifest has no <Id>: ${file}`)
    return id
  }
  /** Whether a registered path is Stylistic's: the bundled manifest or a module manifest. */
  const ours = (path: string) =>
    path === manifestFile || (componentsRoot !== undefined && path.startsWith(componentsRoot + sep))

  const caTrusted = async () => (await run('certutil', ['-user', '-store', 'Root', thumbprint()])).code === 0
  const registered = async (file: string) => {
    const { code, stdout } = await run('reg', ['query', DEVELOPER_KEY, '/v', addinId(file)])
    return code === 0 && stdout.includes(file)
  }
  const addinRegistered = async () => {
    for (const file of known()) if (await registered(file)) return true
    return false
  }
  /** The installed Word's build, or undefined for an ordinary command failure. A timeout stops this operation. */
  const wordBuild = async () => {
    const { code, stdout } = await run('powershell', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      WORD_VERSION_SCRIPT
    ])
    return code === 0 ? /^\d+(\.\d+){3}/.exec(stdout.trim())?.[0] : undefined
  }
  const remove = (name: string) => run('reg', ['delete', DEVELOPER_KEY, '/v', name, '/f'])
  /** The values of Office's sideload list. */
  const listed = async (): Promise<Listed[]> => {
    const { stdout } = await run('reg', ['query', DEVELOPER_KEY])
    return [...stdout.matchAll(/^\s+(\S+)\s+REG_SZ\s+(.+?)\s*$/gm)].map(([, name = '', path = '']) => ({
      name,
      path
    }))
  }

  const notDownloaded = () =>
    new Error(
      `Stylistic for Word is not downloaded yet. Install "${moduleId()}" from the Library screen, then add it to Word here.`
    )

  /** Registers `file` under its add-in id; a module manifest's hash is kept for the next `sync`. */
  const register = async (file: string, values: Listed[]) => {
    // An earlier hub, or an earlier version of the manifest, may have listed it under another add-in id; Word
    // would then see one manifest twice.
    for (const { name, path } of values) if (path === file && name !== addinId(file)) await remove(name)
    const added = await run('reg', [
      'add',
      DEVELOPER_KEY,
      '/v',
      addinId(file),
      '/t',
      'REG_SZ',
      '/d',
      file,
      '/f'
    ])
    if (added.code !== 0) throw new Error('Could not add Stylistic to Word')
    if (file !== manifestFile) writeFileSync(hashFileOf(file), hashOf(file))
  }

  /** Whether `file` must be registered: it is not listed, or it is a module manifest whose content changed. */
  const stale = (file: string, values: Listed[]) =>
    !values.some(({ path }) => path === file) || (file !== manifestFile && changedSinceRegistered(file))

  /** Registers the targets (every one, or only the stale ones), then removes Stylistic's entries no target names. */
  const registerTargets = async (every: boolean) => {
    const wanted = targets()
    const values = await listed()
    for (const file of wanted) if (every || stale(file, values)) await register(file, values)
    // Listed again: a module manifest under the bundled add-in's id has just replaced that entry.
    for (const { name, path } of await listed()) if (ours(path) && !wanted.includes(path)) await remove(name)
  }

  /** The tail of the chain of changes to Word: a removal and a sync never read and write the list at the same time. */
  let queue: Promise<unknown> = Promise.resolve()
  /** Runs `change` once the changes asked for before it have ended. */
  const inTurn = (change: () => Promise<void>): Promise<void> => {
    const next = queue.then(change)
    queue = next.catch(() => undefined)
    return next
  }

  return {
    moduleId,

    /** The build of this Word, as the status read it; undefined when it cannot be read. */
    async build(): Promise<string | undefined> {
      await knownBuild()
      return word?.build
    },

    async status(): Promise<WordStatus> {
      await knownBuild()
      await choose()
      const which = {
        ...(chosen !== WORD_MODULE_ID && { moduleId: chosen }),
        ...chosenRange,
        ...(misfit && { misfit })
      }
      if (!available()) return { available: false, caTrusted: false, addinRegistered: false, ...which }
      const version = manifestValue(targets()[0] ?? manifestFile, 'Version')
      return {
        available: true,
        caTrusted: await caTrusted(),
        addinRegistered: await addinRegistered(),
        ...(version ? { version } : {}),
        ...which
      }
    },

    connect: (): Promise<void> =>
      inTurn(async () => {
        if (served().length === 0) throw notDownloaded()
        if (!existsSync(caFile))
          throw new Error(
            'The local server has not started yet, so there is no certificate for Word to trust'
          )
        // Read again on each connect, so a Word updated while the hub runs gets the other module.
        await readBuild()
        await choose()
        if (targets().length === 0) throw notDownloaded()
        if (
          !(await caTrusted()) &&
          (await run('certutil', ['-user', '-addstore', 'Root', caFile])).code !== 0
        ) {
          throw new Error('Windows did not trust the hub certificate, so Word cannot open Stylistic')
        }
        await registerTargets(true)
      }),

    /**
     * After the served modules changed (module-switch.ts): while Stylistic is in Word, registers each module
     * manifest whose content hash changed and removes the entries nothing serves any more. With no module
     * served, removes only the entries whose file is gone (an uninstalled module, the removed bundle) and
     * leaves a live registration alone until a module is served again. Adds nothing while Stylistic is not
     * in Word.
     */
    sync: (): Promise<void> =>
      inTurn(async () => {
        const values = await listed()
        if (!values.some(({ path }) => ours(path))) return
        await knownBuild()
        await choose()
        const wanted = targets()
        if (wanted.length === 0) {
          for (const { name, path } of values) if (ours(path) && !existsSync(path)) await remove(name)
          return
        }
        await registerTargets(false)
      }),

    disconnect: (): Promise<void> =>
      inTurn(async () => {
        const values = await listed()
        for (const file of known(served())) await remove(addinId(file))
        // A stale entry names a file that is gone, so its id cannot be read back: remove it by its listed name.
        for (const { name, path } of values) if (ours(path)) await remove(name)
        // `reg delete` also fails when the value is already gone, so check the outcome instead.
        if ((await listed()).some(({ path }) => ours(path)))
          throw new Error('Could not remove Stylistic from Word')
      })
  }
}
