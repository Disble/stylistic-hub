import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { moduleToken } from '../../shared/signing/module-token'
import { createObsidianPlugin } from './obsidian-plugin'
import { ensurePluginDir } from './obsidian-plugin.helpers'

/** The module the tests install. */
const ID = 'stylistic-obsidian'
/** The hub token, which must never reach a vault. */
const HUB_TOKEN = 'hub-secret-token'

/** Temp folder holding the module's files, the vaults and the record. */
let root: string
/** The vaults Obsidian's own list names. */
let listed: string[]
/** The version of the module the hub has installed, and where. */
let installed: { dir: string; version: string } | undefined

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'hub-obsidian-'))
  listed = []
  installed = module('1.0.0')
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

/** An installed module folder holding the three files, whose `main.js` says `version`. */
function module(version: string): { dir: string; version: string } {
  const dir = join(root, 'components', ID, version)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ id: ID, version }))
  writeFileSync(join(dir, 'main.js'), `// main ${version}`)
  writeFileSync(join(dir, 'styles.css'), `/* styles ${version} */`)
  return { dir, version }
}

/** A vault folder with `.obsidian`, listed by Obsidian unless `known` is false. */
function vault(name: string, known = true): string {
  const dir = join(root, name)
  mkdirSync(join(dir, '.obsidian'), { recursive: true })
  if (known) listed.push(dir)
  return dir
}

/** The plugin's folder in `dir`. */
const pluginDir = (dir: string) => join(dir, '.obsidian', 'plugins', ID)
/** The file `name` of the plugin folder, as text. */
const read = (dir: string, name: string) => readFileSync(join(pluginDir(dir), name), 'utf8')
/** `community-plugins.json` of `dir`. */
const communityFile = (dir: string) => join(dir, '.obsidian', 'community-plugins.json')

/** The unit under test, over the injected list and module. */
function make() {
  const log = vi.fn<(message: string) => void>()
  const plugin = createObsidianPlugin({
    recordFile: join(root, 'components', 'obsidian-vaults.json'),
    token: HUB_TOKEN,
    vaultList: async () => listed,
    current: () => installed,
    log
  })
  return { plugin, log }
}

describe('install', () => {
  it("copies the module's three files into the vault's plugin folder", async () => {
    const dir = vault('novel')

    await make().plugin.install(ID, dir)

    expect(read(dir, 'manifest.json')).toBe(JSON.stringify({ id: ID, version: '1.0.0' }))
    expect(read(dir, 'main.js')).toBe('// main 1.0.0')
    expect(read(dir, 'styles.css')).toBe('/* styles 1.0.0 */')
  })

  it('creates community-plugins.json with the module id when the vault has none', async () => {
    const dir = vault('novel')

    await make().plugin.install(ID, dir)

    expect(JSON.parse(readFileSync(communityFile(dir), 'utf8'))).toEqual([ID])
  })

  it('keeps the other ids of community-plugins.json and never lists the module twice', async () => {
    const dir = vault('novel')
    writeFileSync(communityFile(dir), JSON.stringify(['dataview']))
    const { plugin } = make()

    await plugin.install(ID, dir)
    await plugin.install(ID, dir)

    expect(JSON.parse(readFileSync(communityFile(dir), 'utf8'))).toEqual(['dataview', ID])
  })

  it("writes the module's own token in data.json, and the hub token nowhere", async () => {
    const dir = vault('novel')

    await make().plugin.install(ID, dir)

    expect(JSON.parse(read(dir, 'data.json'))).toEqual({ token: moduleToken(HUB_TOKEN, ID) })
    for (const name of ['manifest.json', 'main.js', 'styles.css', 'data.json'])
      expect(read(dir, name)).not.toContain(HUB_TOKEN)
    expect(readFileSync(communityFile(dir), 'utf8')).not.toContain(HUB_TOKEN)
    expect(readFileSync(join(root, 'components', 'obsidian-vaults.json'), 'utf8')).not.toContain(HUB_TOKEN)
  })

  it('refuses a folder that has no .obsidian folder, writing nothing', async () => {
    const plain = join(root, 'plain')
    mkdirSync(plain)
    listed.push(plain)

    await expect(make().plugin.install(ID, plain)).rejects.toThrow('is not an Obsidian vault')
    expect(existsSync(join(plain, '.obsidian'))).toBe(false)
  })

  it("refuses a vault that is not in Obsidian's own list, writing nothing", async () => {
    const dir = vault('stranger', false)

    await expect(make().plugin.install(ID, dir)).rejects.toThrow("is not in Obsidian's vault list")
    expect(existsSync(pluginDir(dir))).toBe(false)
    expect(existsSync(communityFile(dir))).toBe(false)
  })

  it('refuses a module id that is not a component id, and a module that is not installed', async () => {
    const dir = vault('novel')
    const { plugin } = make()

    await expect(plugin.install('../evil', dir)).rejects.toThrow('is not a component id')
    await expect(plugin.remove('../evil', dir)).rejects.toThrow('is not a component id')
    installed = undefined
    await expect(plugin.install(ID, dir)).rejects.toThrow(`${ID} is not installed`)
    expect(existsSync(join(dir, '.obsidian', 'plugins'))).toBe(false)
  })
})

describe('what install refuses to touch', () => {
  it('leaves the vault as it is when a file of the module is missing', async () => {
    const dir = vault('novel')
    rmSync(join(installed?.dir ?? '', 'styles.css'))

    await expect(make().plugin.install(ID, dir)).rejects.toThrow(`module ${ID} 1.0.0 has no styles.css`)
    expect(existsSync(pluginDir(dir))).toBe(false)
    expect(existsSync(communityFile(dir))).toBe(false)
  })

  it('leaves a community-plugins.json that is not a list of ids untouched, and writes nothing', async () => {
    const dir = vault('novel')
    writeFileSync(communityFile(dir), '{"not":"a list"}')

    await expect(make().plugin.install(ID, dir)).rejects.toThrow('is not a list of plugin ids')
    expect(readFileSync(communityFile(dir), 'utf8')).toBe('{"not":"a list"}')
    expect(existsSync(pluginDir(dir))).toBe(false)
  })

  it('refuses a plugin folder that is a link leading outside .obsidian, writing and removing nothing there', async () => {
    const dir = vault('novel')
    const outside = join(root, 'outside')
    mkdirSync(outside)
    writeFileSync(join(outside, 'main.js'), 'not ours')
    mkdirSync(join(dir, '.obsidian', 'plugins'))
    symlinkSync(outside, pluginDir(dir), 'junction')
    const { plugin } = make()

    await expect(plugin.install(ID, dir)).rejects.toThrow('leads outside')
    await expect(plugin.remove(ID, dir)).rejects.toThrow('leads outside')
    expect(readFileSync(join(outside, 'main.js'), 'utf8')).toBe('not ours')
    expect(existsSync(join(outside, 'data.json'))).toBe(false)
  })

  it('creates nothing behind a plugins folder that is a link leading outside .obsidian', async () => {
    const dir = vault('novel')
    const outside = join(root, 'outside')
    mkdirSync(outside)
    symlinkSync(outside, join(dir, '.obsidian', 'plugins'), 'junction')

    await expect(make().plugin.install(ID, dir)).rejects.toThrow('leads outside')
    expect(readdirSync(outside)).toEqual([])
  })

  it('refuses a plugin folder name that climbs out of the plugins folder, creating nothing', async () => {
    const dir = vault('novel')

    await expect(ensurePluginDir(dir, '../escaped')).rejects.toThrow('leads outside')
    expect(existsSync(join(dir, '.obsidian', 'escaped'))).toBe(false)
  })

  it.each([
    ['not JSON', '{not json'],
    ['numbers', '[1,2]'],
    ['empty', '']
  ])(
    'leaves a community-plugins.json that is %s byte for byte, and writes nothing',
    async (_case, content) => {
      const dir = vault('novel')
      writeFileSync(communityFile(dir), content)

      await expect(make().plugin.install(ID, dir)).rejects.toThrow()
      expect(readFileSync(communityFile(dir), 'utf8')).toBe(content)
      expect(existsSync(pluginDir(dir))).toBe(false)
    }
  )

  it('keeps the other settings the plugin saved in data.json, and replaces a data.json that is not an object', async () => {
    const dir = vault('novel')
    const { plugin } = make()
    await plugin.install(ID, dir)
    const file = join(pluginDir(dir), 'data.json')
    writeFileSync(file, JSON.stringify({ token: 'old', language: 'es' }))
    await plugin.sync(ID)
    expect(JSON.parse(read(dir, 'data.json'))).toEqual({ token: moduleToken(HUB_TOKEN, ID), language: 'es' })

    writeFileSync(file, '[1, 2]')
    await plugin.sync(ID)
    expect(JSON.parse(read(dir, 'data.json'))).toEqual({ token: moduleToken(HUB_TOKEN, ID) })

    writeFileSync(file, '{broken')
    await plugin.sync(ID)
    expect(JSON.parse(read(dir, 'data.json'))).toEqual({ token: moduleToken(HUB_TOKEN, ID) })
  })

  it('writes no address into the vault: data.json holds the token and the keys the plugin already had', async () => {
    const dir = vault('novel')
    const { plugin } = make()
    await plugin.install(ID, dir)
    writeFileSync(join(pluginDir(dir), 'data.json'), JSON.stringify({ language: 'es', reviews: [1] }))
    await plugin.sync(ID)

    const saved = read(dir, 'data.json')

    expect(Object.keys(JSON.parse(saved)).sort()).toEqual(['language', 'reviews', 'token'])
    // The plugin holds the address as a constant: no scheme, host or hub port reaches a vault.
    expect(saved).not.toMatch(/https?:|localhost|127\.0\.0\.1|4173\d/)
  })

  it('reports a vault it cannot write instead of stopping, and leaves an unreadable community list as it is on removal', async () => {
    const bad = vault('bad')
    const good = vault('good')
    const { plugin, log } = make()
    await plugin.install(ID, bad)
    await plugin.install(ID, good)
    writeFileSync(communityFile(bad), 'not json')

    expect(await plugin.sync(ID)).toEqual({ updated: [good], skipped: [bad] })
    expect(log).toHaveBeenCalledWith(expect.stringContaining(`obsidian vault ${bad}: `))

    expect(await plugin.removeAll(ID)).toEqual({ updated: [bad, good], skipped: [] })
    expect(log).toHaveBeenCalledWith(expect.stringContaining('was left as it is'))
    expect(readFileSync(communityFile(bad), 'utf8')).toBe('not json')
  })

  it('treats a record that is missing, not JSON or not a record as no vaults, and ignores a malformed entry', async () => {
    const dir = vault('novel')
    const record = join(root, 'components', 'obsidian-vaults.json')
    mkdirSync(join(root, 'components'), { recursive: true })
    const { plugin } = make()

    for (const content of ['not json', '"text"', 'null'] as const) {
      writeFileSync(record, content)
      expect(await plugin.vaults(ID)).toEqual([{ path: dir, installed: false }])
    }
    writeFileSync(record, JSON.stringify({ [ID]: [dir], other: 7 }))
    expect(await plugin.vaults(ID)).toEqual([{ path: dir, installed: true }])
    await plugin.install(ID, dir)
    expect(JSON.parse(readFileSync(record, 'utf8'))).toEqual({ [ID]: [dir] })
  })

  it('throws what the disk says when it cannot read a file for another reason than its absence', async () => {
    const dir = vault('novel')
    mkdirSync(communityFile(dir))

    await expect(make().plugin.install(ID, dir)).rejects.toThrow()
  })
})

describe('vaults', () => {
  it('lists the vaults of Obsidian with whether the module is installed in each', async () => {
    const withModule = vault('novel')
    const without = vault('notes')
    const { plugin } = make()
    await plugin.install(ID, withModule)

    expect(await plugin.vaults(ID)).toEqual([
      { path: withModule, installed: true },
      { path: without, installed: false }
    ])
  })

  it('also lists a recorded vault whose folder is gone, marked as missing', async () => {
    const gone = vault('gone')
    const kept = vault('kept')
    const { plugin } = make()
    await plugin.install(ID, gone)
    rmSync(gone, { recursive: true, force: true })
    listed = [kept]

    expect(await plugin.vaults(ID)).toEqual([
      { path: kept, installed: false },
      { path: gone, installed: true, missing: true }
    ])
  })

  it('does not list a vault of another module whose folder is gone', async () => {
    const gone = vault('gone')
    const { plugin } = make()
    await plugin.install(ID, gone)
    rmSync(gone, { recursive: true, force: true })
    listed = []

    expect(await plugin.vaults('another-module')).toEqual([])
  })
})

describe('sync', () => {
  it('rewrites the files and data.json of each recorded vault when a new version is installed', async () => {
    const dir = vault('novel')
    const { plugin } = make()
    await plugin.install(ID, dir)
    installed = module('1.1.0')

    const result = await plugin.sync(ID)

    expect(result).toEqual({ updated: [dir], skipped: [] })
    expect(read(dir, 'main.js')).toBe('// main 1.1.0')
    expect(read(dir, 'styles.css')).toBe('/* styles 1.1.0 */')
    expect(JSON.parse(read(dir, 'manifest.json'))).toEqual({ id: ID, version: '1.1.0' })
  })

  it('rewrites data.json when the hub token changed, and only then', async () => {
    const dir = vault('novel')
    await make().plugin.install(ID, dir)
    const files = ['manifest.json', 'main.js', 'styles.css', 'data.json'].map((name) =>
      join(pluginDir(dir), name)
    )
    const past = new Date(2020, 0, 1)
    for (const file of files) utimesSync(file, past, past)

    await make().plugin.sync(ID)
    expect(files.map((file) => statSync(file).mtimeMs)).toEqual(files.map(() => past.getTime()))

    const renewed = createObsidianPlugin({
      recordFile: join(root, 'components', 'obsidian-vaults.json'),
      token: 'a-new-hub-token',
      vaultList: async () => listed,
      current: () => installed,
      log: () => undefined
    })
    await renewed.sync(ID)

    expect(JSON.parse(read(dir, 'data.json'))).toEqual({ token: moduleToken('a-new-hub-token', ID) })
    expect(statSync(files[1] as string).mtimeMs).toBe(past.getTime())
  })

  it('skips a recorded vault that no longer exists and reports it, still updating the others', async () => {
    const gone = vault('gone')
    const kept = vault('kept')
    const { plugin } = make()
    await plugin.install(ID, gone)
    await plugin.install(ID, kept)
    rmSync(gone, { recursive: true, force: true })
    installed = module('1.1.0')

    const result = await plugin.sync(ID)

    expect(result).toEqual({ updated: [kept], skipped: [gone] })
    expect(read(kept, 'main.js')).toBe('// main 1.1.0')
  })
})

describe('remove', () => {
  it('removes only the four files and the id, leaving the plugin’s own files and the other ids', async () => {
    const dir = vault('novel')
    const other = vault('notes')
    writeFileSync(communityFile(dir), JSON.stringify(['dataview']))
    const { plugin } = make()
    await plugin.install(ID, dir)
    await plugin.install(ID, other)
    writeFileSync(join(pluginDir(dir), 'reviews.json'), '{"saved":true}')

    await plugin.remove(ID, dir)

    for (const name of ['manifest.json', 'main.js', 'styles.css', 'data.json'])
      expect(existsSync(join(pluginDir(dir), name))).toBe(false)
    expect(read(dir, 'reviews.json')).toBe('{"saved":true}')
    expect(JSON.parse(readFileSync(communityFile(dir), 'utf8'))).toEqual(['dataview'])
    expect(await plugin.vaults(ID)).toEqual([
      { path: dir, installed: false },
      { path: other, installed: true }
    ])
  })

  it('does nothing in a vault the module was never installed in', async () => {
    const dir = vault('novel')
    const { plugin } = make()

    await plugin.remove(ID, dir)

    expect(existsSync(join(dir, '.obsidian', 'plugins'))).toBe(false)
    expect(existsSync(communityFile(dir))).toBe(false)
    expect(await plugin.vaults(ID)).toEqual([{ path: dir, installed: false }])
  })

  it('removes the module from every recorded vault when it is uninstalled, and clears the record', async () => {
    const one = vault('one')
    const two = vault('two')
    const { plugin } = make()
    await plugin.install(ID, one)
    await plugin.install(ID, two)
    rmSync(two, { recursive: true, force: true })

    const result = await plugin.removeAll(ID)

    expect(result).toEqual({ updated: [one], skipped: [two] })
    expect(existsSync(join(pluginDir(one), 'main.js'))).toBe(false)
    expect(JSON.parse(readFileSync(communityFile(one), 'utf8'))).toEqual([])
    expect(await make().plugin.sync(ID)).toEqual({ updated: [], skipped: [] })
  })

  it("refuses a vault that is not in Obsidian's own list", async () => {
    const dir = vault('stranger', false)

    await expect(make().plugin.remove(ID, dir)).rejects.toThrow("is not in Obsidian's vault list")
  })

  it('forgets a recorded vault whose folder is gone, writing nothing at that path', async () => {
    const gone = vault('gone')
    const { plugin } = make()
    await plugin.install(ID, gone)
    rmSync(gone, { recursive: true, force: true })
    listed = []

    await plugin.remove(ID, gone)

    expect(existsSync(gone)).toBe(false)
    expect(await plugin.vaults(ID)).toEqual([])
    expect(await plugin.sync(ID)).toEqual({ updated: [], skipped: [] })
  })

  it('still refuses a vault that is neither listed nor recorded, even when its folder does not exist', async () => {
    const stranger = join(root, 'stranger')

    await expect(make().plugin.remove(ID, stranger)).rejects.toThrow("is not in Obsidian's vault list")
  })
})
