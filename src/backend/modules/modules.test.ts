import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadModules } from './modules'

/** Temp folder holding the module directories. */
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'hub-modules-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

/** A module directory whose manifest names `version`. */
function moduleDir(name: string, version: string): string {
  const dir = join(root, name)
  mkdirSync(dir)
  writeFileSync(
    join(dir, 'manifest.xml'),
    `<?xml version="1.0"?><OfficeApp><Id>x</Id><Version>${version}</Version></OfficeApp>`
  )
  return dir
}

describe('loadModules', () => {
  it('serves no module when STYLISTIC_MODULES is absent', () => {
    expect(loadModules(undefined)).toEqual([])
  })

  it("reads each module's directory, its API scopes and the version its manifest names", () => {
    const dir = moduleDir('addin', '1.2.3.0')

    expect(
      loadModules(JSON.stringify({ 'stylistic-addon': { dir, scopes: ['status', 'analyses'] } }))
    ).toEqual([{ id: 'stylistic-addon', dir, version: '1.2.3.0', scopes: ['status', 'analyses'] }])
  })

  it('refuses a value that is not JSON', () => {
    expect(() => loadModules('{stylistic-addon')).toThrow(/^STYLISTIC_MODULES is not JSON/)
  })

  it.each([
    ['an id that is not a component id', { '../x': { dir: 'C:\\m', scopes: [] } }],
    ['a relative directory', { 'stylistic-addon': { dir: 'm/addin', scopes: [] } }],
    ['a value that is not an object', ['C:\\m']],
    ['a module given as a bare directory', { 'stylistic-addon': 'C:\\m' }],
    ['a module without scopes', { 'stylistic-addon': { dir: 'C:\\m' } }]
  ])('refuses %s', (_case, value) => {
    expect(() => loadModules(JSON.stringify(value))).toThrow(/^STYLISTIC_MODULES must be/)
  })

  it('drops a scope that is not an API route group and says why, so the backend still starts', () => {
    const dir = moduleDir('addin', '1.0.0.0')
    const log = vi.fn<(message: string) => void>()

    expect(
      loadModules(JSON.stringify({ 'stylistic-addon': { dir, scopes: ['admin', 'status'] } }), log)
    ).toEqual([{ id: 'stylistic-addon', dir, version: '1.0.0.0', scopes: ['status'] }])
    expect(log).toHaveBeenCalledExactlyOnceWith(
      'STYLISTIC_MODULES: module stylistic-addon declares an unknown scope admin, so its token does not get it'
    )
  })

  it('drops a module whose manifest names no version and says why, serving the others', () => {
    const empty = join(root, 'empty')
    mkdirSync(empty)
    const dir = moduleDir('addin', '1.0.0.0')
    const log = vi.fn<(message: string) => void>()

    expect(
      loadModules(
        JSON.stringify({
          'broken-addon': { dir: empty, scopes: [] },
          'stylistic-addon': { dir, scopes: [] }
        }),
        log
      )
    ).toEqual([{ id: 'stylistic-addon', dir, version: '1.0.0.0', scopes: [] }])
    expect(log).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(
        /^STYLISTIC_MODULES: module broken-addon has no <Version> in .*manifest\.xml, so it is not served$/
      )
    )
  })
})

describe('loadModules with an obsidian-plugin module', () => {
  /** A plugin directory whose manifest.json names `version`. */
  function pluginDir(version: string | undefined): string {
    const dir = join(root, 'plugin')
    mkdirSync(dir)
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(version === undefined ? {} : { version }))
    return dir
  }

  it('reads its version from manifest.json, keeps its known scopes and marks its kind', () => {
    const dir = pluginDir('0.3.1')
    const log = vi.fn<(message: string) => void>()

    expect(
      loadModules(
        JSON.stringify({
          'stylistic-obsidian': { kind: 'obsidian-plugin', dir, scopes: ['status', 'admin'] }
        }),
        log
      )
    ).toEqual([
      { id: 'stylistic-obsidian', kind: 'obsidian-plugin', dir, version: '0.3.1', scopes: ['status'] }
    ])
    expect(log).toHaveBeenCalledExactlyOnceWith(
      'STYLISTIC_MODULES: module stylistic-obsidian declares an unknown scope admin, so its token does not get it'
    )
  })

  it('drops a plugin whose manifest.json names no version and says why', () => {
    const dir = pluginDir(undefined)
    const log = vi.fn<(message: string) => void>()

    expect(
      loadModules(JSON.stringify({ 'stylistic-obsidian': { kind: 'obsidian-plugin', dir, scopes: [] } }), log)
    ).toEqual([])
    expect(log).toHaveBeenCalledExactlyOnceWith(
      expect.stringMatching(
        /^STYLISTIC_MODULES: module stylistic-obsidian has no version in .*manifest\.json, so it is not granted a token$/
      )
    )
  })
})
