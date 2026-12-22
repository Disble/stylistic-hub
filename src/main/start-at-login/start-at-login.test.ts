import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStartAtLogin } from './start-at-login'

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
/** The choice file inside `dir`, not created until a choice is saved. */
let file: string

beforeEach(() => {
  failRename.next = false
  dir = mkdtempSync(join(tmpdir(), 'start-at-login-'))
  file = join(dir, 'startup.json')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('createStartAtLogin', () => {
  it('is on for a new install and follows whether Word needs the hub', async () => {
    const apply = vi.fn()
    const startup = createStartAtLogin({ file, apply })

    await expect(startup.get()).resolves.toBe(true)
    expect(apply).not.toHaveBeenCalled()
    startup.wordNeedsHub(true)
    expect(apply).toHaveBeenLastCalledWith(true)
    startup.wordNeedsHub(false)
    expect(apply).toHaveBeenLastCalledWith(false)
  })

  it('keeps the hub out of Windows startup once turned off, also after a restart', async () => {
    const apply = vi.fn()
    const startup = createStartAtLogin({ file, apply })
    startup.wordNeedsHub(true)

    await expect(startup.set(false)).resolves.toBe(false)
    expect(apply).toHaveBeenLastCalledWith(false)

    const restarted = vi.fn()
    const next = createStartAtLogin({ file, apply: restarted })
    await expect(next.get()).resolves.toBe(false)
    next.wordNeedsHub(true)
    expect(restarted).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('puts the hub back in Windows startup when turned on again while Word needs it', async () => {
    const apply = vi.fn()
    const startup = createStartAtLogin({ file, apply })
    startup.wordNeedsHub(true)
    await startup.set(false)

    await expect(startup.set(true)).resolves.toBe(true)
    expect(apply).toHaveBeenLastCalledWith(true)
    await expect(createStartAtLogin({ file, apply: vi.fn() }).get()).resolves.toBe(true)
  })

  it('turns it off at once while the Word status is unknown and does not undo the opt-out later', async () => {
    const apply = vi.fn()
    const startup = createStartAtLogin({ file, apply })

    await expect(startup.set(false)).resolves.toBe(false)
    expect(apply).toHaveBeenCalledExactlyOnceWith(false)
    startup.wordNeedsHub(true)
    expect(apply).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('turns it off at startup when the saved choice is off, before Word answers', async () => {
    writeFileSync(file, JSON.stringify({ startAtLogin: false }))
    const apply = vi.fn()
    const startup = createStartAtLogin({ file, apply })

    expect(apply).toHaveBeenCalledExactlyOnceWith(false)
    await expect(startup.get()).resolves.toBe(false)
    startup.wordNeedsHub(true)
    expect(apply).toHaveBeenCalledExactlyOnceWith(false)
    startup.wordNeedsHub(false)
    expect(apply).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('rejects a replacement it cannot rename, keeps the previous file and applies nothing', async () => {
    const apply = vi.fn()
    const startup = createStartAtLogin({ file, apply })
    startup.wordNeedsHub(true)
    await startup.set(false)
    apply.mockClear()
    failRename.next = true

    await expect(startup.set(true)).rejects.toThrow('EBUSY')

    expect(apply).not.toHaveBeenCalled()
    await expect(startup.get()).resolves.toBe(false)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ startAtLogin: false })
    expect(readdirSync(dir)).toEqual(['startup.json'])
  })

  it.each(['not json', 'false', 'null', '{}'])(
    'reads a file it cannot understand as on: %s',
    async (contents) => {
      writeFileSync(file, contents)

      await expect(createStartAtLogin({ file, apply: vi.fn() }).get()).resolves.toBe(true)
    }
  )

  it('rejects a choice it cannot save and leaves Windows startup as it was', async () => {
    const apply = vi.fn()
    const blocked = join(dir, 'a-file')
    writeFileSync(blocked, '')
    const startup = createStartAtLogin({ file: join(blocked, 'startup.json'), apply })
    startup.wordNeedsHub(true)
    apply.mockClear()

    await expect(startup.set(false)).rejects.toThrow()
    expect(apply).not.toHaveBeenCalled()
    await expect(startup.get()).resolves.toBe(true)
  })

  it('stores the choice as JSON', async () => {
    await createStartAtLogin({ file, apply: vi.fn() }).set(false)

    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ startAtLogin: false })
  })
})
