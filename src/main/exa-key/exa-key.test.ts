import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createExaKey } from './exa-key'

/** When set, the next rename fails, as a full disk or a lock would. */
const failRename = vi.hoisted(() => ({ next: false }))

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  return {
    ...actual,
    rename: async (...args: Parameters<typeof actual.rename>) => {
      if (failRename.next) {
        failRename.next = false
        throw new Error('EBUSY: rename failed')
      }
      return actual.rename(...args)
    }
  }
})

/** A fresh temporary directory for each test, removed afterwards. */
let dir: string
/** The key file inside `dir`, not created until a key is saved. */
let file: string

beforeEach(() => {
  failRename.next = false
  dir = mkdtempSync(join(tmpdir(), 'exa-key-'))
  file = join(dir, 'exa-key.json')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('createExaKey', () => {
  it('has no key until one is saved, trims it and writes the JSON file atomically', async () => {
    const keys = createExaKey({ file })

    await expect(keys.saved()).resolves.toBe(false)
    await keys.save('  exa-secret  ')

    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ key: 'exa-secret' })
    expect(readdirSync(dir)).toEqual(['exa-key.json'])
    await expect(keys.saved()).resolves.toBe(true)
  })

  it('removes the saved key, and removing it again does nothing', async () => {
    const keys = createExaKey({ file })
    await keys.save('exa-secret')

    await keys.remove()

    await expect(keys.saved()).resolves.toBe(false)
    await expect(keys.remove()).resolves.toBeUndefined()
    expect(readdirSync(dir)).toEqual([])
  })

  it.each(['', '  \t  '])('rejects a blank key %j without creating a file', async (blank) => {
    const keys = createExaKey({ file })

    await expect(keys.save(blank)).rejects.toThrow()

    expect(readdirSync(dir)).toEqual([])
    await expect(keys.saved()).resolves.toBe(false)
  })

  it('rejects a multi-line key and never echoes it in the error', async () => {
    const keys = createExaKey({ file })
    const secret = 'first-line\nsecond-line'

    const error = await keys.save(secret).catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(Error)
    expect((error as Error).message).not.toContain('first-line')
    expect((error as Error).message).not.toContain('second-line')
    expect(readdirSync(dir)).toEqual([])
  })

  it.each([
    ['missing', undefined],
    ['not JSON', 'not json'],
    ['an array', '[]'],
    ['null', 'null'],
    ['a number', '123'],
    ['a numeric key', '{"key": 4}'],
    ['a blank key', '{"key": "   "}'],
    ['a multi-line key', '{"key": "one\\ntwo"}']
  ])('reads a %s file as no key', async (_name, contents) => {
    if (contents !== undefined) writeFileSync(file, contents)

    await expect(createExaKey({ file }).saved()).resolves.toBe(false)
  })

  it('keeps the previous key and no temporary file when a replacement cannot be renamed', async () => {
    const keys = createExaKey({ file })
    await keys.save('old-secret')
    failRename.next = true

    await expect(keys.save('new-secret')).rejects.toThrow('EBUSY')

    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ key: 'old-secret' })
    expect(readdirSync(dir)).toEqual(['exa-key.json'])
    await expect(keys.saved()).resolves.toBe(true)
  })
})
