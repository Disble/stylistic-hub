import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { obsidianConfigFile } from './obsidian-vault-list.helpers'
import { obsidianFound, readVaultList } from './obsidian-vault-list'

/** Temp folder holding the fake Obsidian config and the vaults. */
let root: string

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'hub-vault-list-'))
})

afterEach(() => {
  rmSync(root, { recursive: true, force: true })
})

/** A folder under `root`, with a `.obsidian` folder when `vault`. */
function folder(name: string, vault: boolean): string {
  const dir = join(root, name)
  mkdirSync(join(dir, vault ? '.obsidian' : ''), { recursive: true })
  return dir
}

describe('obsidianConfigFile', () => {
  it('is obsidian.json in the obsidian folder of the roaming app data', () => {
    expect(obsidianConfigFile(join(root, 'Roaming'))).toBe(join(root, 'Roaming', 'obsidian', 'obsidian.json'))
  })
})

describe('obsidianFound', () => {
  it('is true once Obsidian has kept its own list on this computer, and false with no list or a folder in its place', async () => {
    const file = join(root, 'obsidian.json')
    expect(await obsidianFound(file)).toBe(false)
    mkdirSync(file)
    expect(await obsidianFound(file)).toBe(false)
    rmSync(file, { recursive: true })
    writeFileSync(file, '{}')
    expect(await obsidianFound(file)).toBe(true)
  })
})

describe('readVaultList', () => {
  it("returns the paths of Obsidian's own list that still exist with a .obsidian folder", async () => {
    const file = join(root, 'obsidian.json')
    const novel = folder('novel', true)
    const notVault = folder('plain', false)
    writeFileSync(
      file,
      JSON.stringify({
        vaults: {
          a: { path: novel, ts: 1, open: true },
          b: { path: notVault, ts: 2 },
          c: { path: join(root, 'gone'), ts: 3 }
        }
      })
    )

    expect(await readVaultList(file)).toEqual([novel])
  })

  it.each([
    ['a missing file', undefined],
    ['a file that is not JSON', '{vaults'],
    ['a file without vaults', '{"other":1}']
  ])('returns an empty list for %s', async (_case, content) => {
    const file = join(root, 'obsidian.json')
    if (content !== undefined) writeFileSync(file, content)

    expect(await readVaultList(file)).toEqual([])
  })
})
