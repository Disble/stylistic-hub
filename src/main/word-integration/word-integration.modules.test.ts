import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WORD_MODULE_ID } from '../../shared/bridge'
import { createWordIntegration } from './word-integration'
import { DEVELOPER_KEY, MIN_WORD } from './word-integration.constants'
import { writeCa } from './word-integration.fixtures'
import type { RunCommand, WordCandidate } from './word-integration.types'

/** Folder with the CA. */
let dir: string
/** Where the CA certificate is. */
let caFile: string

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'hub-word-modules-'))
  caFile = (await writeCa(dir)).file
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** Answers `powershell` with Word's `build` (unreadable when undefined) and `reg` over `registry`. */
async function fakeCommand(
  build: string | undefined,
  registry: Map<string, string>,
  command: string,
  args: string[]
): ReturnType<RunCommand> {
  if (command === 'powershell') return build ? { code: 0, stdout: `${build}\r\n` } : { code: 1, stdout: '' }
  if (command !== 'reg') return { code: 0, stdout: '' }
  if (args[0] === 'add') registry.set(String(args[3]), String(args[7]))
  if (args[0] === 'delete') registry.delete(String(args[3]))
  if (args[0] !== 'query') return { code: 0, stdout: '' }
  const only = args[2] === '/v' ? String(args[3]) : undefined
  const rows = [...registry].filter(([name]) => only === undefined || name === only)
  if (only !== undefined && rows.length === 0) return { code: 1, stdout: '' }
  const lines = rows.map(([name, path]) => `    ${name}    REG_SZ    ${path}`)
  return { code: 0, stdout: [DEVELOPER_KEY, ...lines, ''].join('\r\n') }
}

describe('the module Word gets by what modules declare', () => {
  /** A Word 2016 build and a current one. */
  const OLD = '16.0.9126.2116'
  const CURRENT = '16.0.17928.20114'
  const LEGACY = 'word-for-old-word'
  /** What a module for an old Word declares: it supports every build before `MIN_WORD`. */
  const legacy: WordCandidate = {
    id: LEGACY,
    kind: 'office-addin',
    provides: { role: 'word-corrector' },
    requires: { word: { before: MIN_WORD.build } }
  }
  /** The module of the first releases: it declares nothing. */
  const undeclared: WordCandidate = { id: WORD_MODULE_ID, kind: 'office-addin' }
  let components: string

  /** The stable manifest of `id`, written when `installed`; each module has its own Office `<Id>`. */
  const manifestOf = (id: string) => join(components, id, 'manifest.xml')
  const officeId = (id: string) => `id-of-${id}`
  const install = (id: string) => {
    mkdirSync(join(components, id), { recursive: true })
    writeFileSync(manifestOf(id), `<OfficeApp><Id>${officeId(id)}</Id><Version>1.0.0.0</Version></OfficeApp>`)
  }

  beforeEach(() => {
    components = join(dir, 'components')
  })

  /** A Word whose registry keeps its values, and whose installed build is `build` (unreadable when undefined). */
  const wordWith = (
    build: string | undefined,
    installed: string[],
    candidates: WordCandidate[],
    registry = new Map<string, string>()
  ) => {
    for (const id of installed) install(id)
    const run = vi.fn<RunCommand>(async (command, args) => fakeCommand(build, registry, command, args))
    const word = createWordIntegration({
      run,
      caFile,
      manifestFile: join(dir, 'missing.xml'),
      moduleManifests: () => installed.map(manifestOf),
      manifestOf,
      componentsRoot: components,
      wordModules: async () => candidates
    })
    return { run, word, registry }
  }

  it('chooses the module whose declared range holds an old Word, not the undeclared one', async () => {
    const { word } = wordWith(OLD, [], [undeclared, legacy])

    expect((await word.status()).moduleId).toBe(LEGACY)
    expect(word.moduleId()).toBe(LEGACY)
  })

  it('says which Word the chosen module works with, by year, and the builds behind it', async () => {
    expect(await wordWith(OLD, [], [undeclared, legacy]).word.status()).toMatchObject({
      worksWith: 'Word before 2024',
      buildRange: 'before 16.0.16731.20234'
    })
    expect(await wordWith(CURRENT, [], [undeclared, legacy]).word.status()).toMatchObject({
      worksWith: 'Word 2024 or later, and Microsoft 365',
      buildRange: '16.0.16731.20234 or later'
    })
    const window: WordCandidate = {
      id: 'word-window',
      kind: 'office-addin',
      provides: { role: 'word-corrector' },
      requires: { word: { from: '16.0.10000.0', before: '16.0.12000.0' } }
    }
    expect(await wordWith('16.0.11000.0', [], [window]).word.status()).toMatchObject({
      worksWith: 'Word build 16.0.10000.0 up to build 16.0.12000.0',
      buildRange: '16.0.10000.0 up to 16.0.12000.0'
    })
    const from: WordCandidate = { ...window, id: 'word-from', requires: { word: { from: '16.0.10000.0' } } }
    expect(await wordWith(CURRENT, [], [from]).word.status()).toMatchObject({
      worksWith: 'Word build 16.0.10000.0 or later',
      buildRange: '16.0.10000.0 or later'
    })
  })

  it('keeps a current Word, and one whose build cannot be read, on the undeclared module', async () => {
    for (const build of [CURRENT, MIN_WORD.build, undefined]) {
      const { word } = wordWith(build, [], [legacy, undeclared])
      expect((await word.status()).moduleId).toBeUndefined()
      expect(word.moduleId()).toBe(WORD_MODULE_ID)
    }
  })

  it('reads `from` as the first build supported and `before` as the first build no longer supported', async () => {
    const window: WordCandidate = {
      id: 'word-window',
      kind: 'office-addin',
      provides: { role: 'word-corrector' },
      requires: { word: { from: '16.0.10000.0', before: '16.0.12000.0' } }
    }
    const chosen = async (build: string) => {
      const { word } = wordWith(build, [], [window])
      await word.status()
      return word.moduleId()
    }

    expect(await chosen('16.0.10000.0')).toBe('word-window')
    expect(await chosen('16.0.11999.5')).toBe('word-window')
    expect(await chosen('16.0.9999.9')).toBe(WORD_MODULE_ID)
    expect(await chosen('16.0.12000.0')).toBe(WORD_MODULE_ID)
  })

  it('never chooses a module of another role, or of another kind, and falls back when none fits', async () => {
    const docs: WordCandidate = {
      id: 'docs-corrector',
      kind: 'office-addin',
      provides: { role: 'docs-corrector' },
      requires: { word: { before: MIN_WORD.build } }
    }
    const server: WordCandidate = { id: 'a-server', kind: 'server', provides: { role: 'word-corrector' } }

    const { word } = wordWith(OLD, [], [docs, server, undeclared])

    expect((await word.status()).moduleId).toBeUndefined()
    expect(word.moduleId()).toBe(WORD_MODULE_ID)
    expect(wordWith(OLD, [], []).word.moduleId()).toBe(WORD_MODULE_ID)
  })

  it('skips the declarations it cannot read instead of failing the status', async () => {
    const failing = createWordIntegration({
      caFile,
      manifestFile: join(dir, 'missing.xml'),
      run: async () => ({ code: 1, stdout: '' }),
      wordModules: () => Promise.reject(new Error('unreadable'))
    })

    expect(await failing.status()).toMatchObject({ available: false })
    expect(failing.moduleId()).toBe(WORD_MODULE_ID)
  })

  it('reads the Word build once for the status, however often the status is read', async () => {
    const { run, word } = wordWith(OLD, [LEGACY], [legacy])

    await word.status()
    await word.status()

    expect(run.mock.calls.filter(([command]) => command === 'powershell')).toHaveLength(1)
  })

  it('connects an old Word with the chosen manifest only and removes the other module’s registration', async () => {
    const registry = new Map([[officeId(WORD_MODULE_ID), manifestOf(WORD_MODULE_ID)]])
    const { word } = wordWith(OLD, [WORD_MODULE_ID, LEGACY], [undeclared, legacy], registry)

    await word.connect()

    expect([...registry]).toEqual([[officeId(LEGACY), manifestOf(LEGACY)]])
  })

  it('refuses an old Word until the chosen module is downloaded, even with the undeclared one installed', async () => {
    const { run, word } = wordWith(OLD, [WORD_MODULE_ID], [undeclared, legacy])

    await expect(word.connect()).rejects.toThrow(
      `Stylistic for Word is not downloaded yet. Install "${LEGACY}" from the Library screen, then add it to Word here.`
    )
    expect(run).not.toHaveBeenCalledWith('reg', expect.arrayContaining(['add']))
    expect(await word.status()).toEqual({
      available: false,
      caTrusted: false,
      addinRegistered: false,
      moduleId: LEGACY,
      worksWith: 'Word before 2024',
      buildRange: 'before 16.0.16731.20234',
      misfit: WORD_MODULE_ID
    })
  })

  it('reports the installed module that does not fit only while the chosen one is not installed', async () => {
    const both = wordWith(OLD, [WORD_MODULE_ID, LEGACY], [undeclared, legacy])
    const alone = wordWith(OLD, [LEGACY], [undeclared, legacy])

    expect(await both.word.status()).not.toHaveProperty('misfit')
    expect(await alone.word.status()).not.toHaveProperty('misfit')
  })

  it('reports nothing for a current Word, or one whose build cannot be read, with the first module only', async () => {
    for (const build of [CURRENT, undefined]) {
      const { word } = wordWith(build, [WORD_MODULE_ID], [undeclared, legacy])
      expect(await word.status()).not.toHaveProperty('misfit')
    }
  })

  it('registers the chosen module and drops the other registration once the switch is served', async () => {
    const registry = new Map([[officeId(WORD_MODULE_ID), manifestOf(WORD_MODULE_ID)]])
    const { word } = wordWith(OLD, [LEGACY], [undeclared, legacy], registry)

    await word.sync()

    expect([...registry]).toEqual([[officeId(LEGACY), manifestOf(LEGACY)]])
  })

  it('stays out of Word when the user removes it while a sync is running', async () => {
    const registry = new Map([[officeId(WORD_MODULE_ID), manifestOf(WORD_MODULE_ID)]])
    const { run, word } = wordWith(CURRENT, [WORD_MODULE_ID], [undeclared], registry)
    let answerBuild: () => void = () => undefined
    const buildAsked = new Promise<void>((resolve) => (answerBuild = resolve))
    run.mockImplementation(async (command, args) => {
      if (command === 'powershell') await buildAsked
      return fakeCommand(CURRENT, registry, command, args)
    })

    const sync = word.sync()
    await vi.waitFor(() => expect(run).toHaveBeenCalledWith('powershell', expect.anything()))
    const removal = word.disconnect()
    // Long enough for a removal that does not wait for the sync to finish first.
    await new Promise((resolve) => setImmediate(resolve))
    answerBuild()
    await Promise.all([sync, removal])

    expect([...registry]).toEqual([])
  })

  it('tells the Word build it read, for the Library to judge the cards', async () => {
    expect(await wordWith(OLD, [], []).word.build()).toBe(OLD)
    expect(await wordWith(undefined, [], []).word.build()).toBeUndefined()
  })

  it('keeps a current Word on the undeclared module, ignoring a legacy one that is also installed', async () => {
    const registry = new Map([[officeId(LEGACY), manifestOf(LEGACY)]])
    const { word } = wordWith(CURRENT, [WORD_MODULE_ID, LEGACY], [undeclared, legacy], registry)

    await word.connect()

    expect([...registry]).toEqual([[officeId(WORD_MODULE_ID), manifestOf(WORD_MODULE_ID)]])
  })

  it('keeps the other module out of Word when a module changes later', async () => {
    const registry = new Map([[officeId(WORD_MODULE_ID), manifestOf(WORD_MODULE_ID)]])
    const { word } = wordWith(OLD, [WORD_MODULE_ID, LEGACY], [undeclared, legacy], registry)

    await word.sync()

    expect([...registry]).toEqual([[officeId(LEGACY), manifestOf(LEGACY)]])
  })
})
