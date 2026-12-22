import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStartAtLogin } from './start-at-login'

/** A fresh temporary directory for each test, removed afterwards. */
let dir: string
/** The choice file inside `dir`, not created until a choice is saved. */
let file: string

beforeEach(() => {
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

  it('only saves a choice made before the Word status is known', async () => {
    const apply = vi.fn()
    const startup = createStartAtLogin({ file, apply })

    await startup.set(false)
    expect(apply).not.toHaveBeenCalled()
    startup.wordNeedsHub(true)
    expect(apply).toHaveBeenCalledExactlyOnceWith(false)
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
