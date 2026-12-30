// The hub window and Windows startup behavior at the mocked-Electron boundary.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExaKey } from '../exa-key'
import type { StartAtLogin } from '../start-at-login'
import { boot, currentLogin, hubState, legacyLogin, settle } from './app-lifecycle.test.helpers'

/** The shared mocked-Electron state of these tests. */
const hub = hubState()

/** The legacy startup entry an earlier hub left under Electron's default name. */
const LEGACY_LOGIN = legacyLogin()

/** Temporary userData folders of the tests, removed after each one. */
const temporary = new Set<string>()

/** Boots the hub, releases the modules and lets the Word status decision run. */
async function bootConnected(): Promise<void> {
  await boot()
  hub.release()
  await settle()
}

/** A fresh userData folder in the system temp folder, with an optional saved startup.json. */
function tempUserData(contents?: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'hub-startup-'))
  temporary.add(dir)
  hub.flags.userData = dir
  if (contents !== undefined) writeFileSync(join(dir, 'startup.json'), contents)
  return dir
}

/** The start-at-login source the app registered for the Settings screen's IPC. */
function startupSource(): StartAtLogin {
  return hub.registerPreferences.mock.calls[0]?.[1] as StartAtLogin
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  hub.reset()
  vi.stubGlobal('process', { ...process, resourcesPath: 'isolated-resources' })
})
afterEach(() => {
  for (const dir of temporary) rmSync(dir, { recursive: true, force: true })
  temporary.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the hub window', () => {
  /** The handler the hub registered for an Electron app event. */
  async function appHandler(event: string) {
    const { app } = await import('electron')
    const call = vi.mocked(app.on).mock.calls.find(([name]) => name === event)
    return call?.[1] as (...args: unknown[]) => void
  }

  it('stays closed when Windows starts the hub, even if Windows starts it twice', async () => {
    vi.stubGlobal('process', {
      ...process,
      resourcesPath: 'isolated-resources',
      argv: ['hub.exe', '--background']
    })
    await boot()
    expect(hub.windows.opened).toBe(0)

    const secondInstance = await appHandler('second-instance')
    secondInstance({}, ['hub.exe', '--background'])
    expect(hub.windows.opened).toBe(0)

    secondInstance({}, ['hub.exe'])
    expect(hub.windows.opened).toBe(1)
  })

  it('opens when the user starts the hub', async () => {
    vi.stubGlobal('process', { ...process, resourcesPath: 'isolated-resources', argv: ['hub.exe'] })
    await boot()

    expect(hub.windows.opened).toBe(1)
  })
})

describe('Windows startup', () => {
  it('removes the legacy entry on every packaged start, before Word status decides the current entry', async () => {
    await boot()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN]])

    hub.release()
    await settle()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(true)]])
  })

  it.each([
    { name: 'with the switch on', file: undefined, on: true },
    { name: 'with the switch off', file: '{"startAtLogin":false}', on: false },
    { name: 'when Word is not connected', file: undefined, on: false }
  ])('removes the legacy entry $name', async ({ name, file, on }) => {
    tempUserData(file)
    if (name === 'when Word is not connected')
      hub.word.status.mockResolvedValue({ available: false, addinRegistered: false })
    await bootConnected()

    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(on)]])
  })

  it('removes the legacy entry even when the Word status cannot be read', async () => {
    const error = new Error('Word is unavailable')
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    hub.word.status.mockRejectedValue(error)
    await boot()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN]])

    hub.release()
    await settle()
    expect(log).toHaveBeenCalledWith('Could not read Word status:', error)
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN]])
  })

  it('turns the current entry off before Word answers when the saved choice is off', async () => {
    tempUserData('{"startAtLogin":false}')
    let finishStatus: (value: { available: boolean; addinRegistered: boolean }) => void = () => undefined
    hub.word.status.mockReturnValue(
      new Promise((resolve) => {
        finishStatus = resolve
      })
    )
    await boot()

    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(false)]])

    hub.release()
    await settle()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(false)]])

    finishStatus({ available: true, addinRegistered: true })
    await settle()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(false)]])
  })

  it('turns the current entry off at startup when saved off even if Word status fails', async () => {
    tempUserData('{"startAtLogin":false}')
    const error = new Error('Word is unavailable')
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    hub.word.status.mockRejectedValue(error)
    await boot()

    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(false)]])

    hub.release()
    await settle()
    expect(log).toHaveBeenCalledWith('Could not read Word status:', error)
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(false)]])
  })

  it('turns the current entry off at once while the Word status is still pending', async () => {
    tempUserData()
    let finishStatus: (value: { available: boolean; addinRegistered: boolean }) => void = () => undefined
    hub.word.status.mockReturnValue(
      new Promise((resolve) => {
        finishStatus = resolve
      })
    )
    await boot()
    hub.release()
    await settle()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN]])
    hub.login.mockClear()

    await expect(startupSource().set(false)).resolves.toBe(false)
    expect(hub.login).toHaveBeenCalledExactlyOnceWith(currentLogin(false))

    finishStatus({ available: true, addinRegistered: true })
    await settle()
    expect(hub.login).toHaveBeenCalledExactlyOnceWith(currentLogin(false))
  })

  it('does not touch either entry when the hub is not packaged', async () => {
    hub.flags.isPackaged = false
    await bootConnected()

    expect(hub.login).not.toHaveBeenCalled()
  })

  it('turns the current entry off and keeps it off across a restart', async () => {
    const dir = tempUserData()
    await bootConnected()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(true)]])
    hub.login.mockClear()

    await expect(startupSource().set(false)).resolves.toBe(false)
    expect(hub.login).toHaveBeenCalledExactlyOnceWith(currentLogin(false))

    vi.resetModules()
    vi.clearAllMocks()
    hub.reset()
    hub.flags.userData = dir
    await bootConnected()

    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(false)]])
    await expect(startupSource().get()).resolves.toBe(false)
  })

  it('puts the current entry back with --background when turned on while Word is connected', async () => {
    tempUserData('{"startAtLogin":false}')
    await bootConnected()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(false)]])
    hub.login.mockClear()

    await expect(startupSource().set(true)).resolves.toBe(true)

    expect(hub.login).toHaveBeenCalledExactlyOnceWith(currentLogin(true))
  })

  it.each([
    { state: 'missing', contents: undefined },
    { state: 'corrupt', contents: 'not json' }
  ])('starts with Windows when startup.json is $state', async ({ contents }) => {
    tempUserData(contents)
    await bootConnected()

    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(true)]])
    await expect(startupSource().get()).resolves.toBe(true)
  })

  it('wires the Exa key file to the backend and the key source to the Settings screen', async () => {
    const dir = tempUserData()
    await boot()

    const [options] = hub.createBackend.mock.calls[0] as unknown as [{ exaKeyFile: string }]
    expect(options.exaKeyFile).toBe(join(dir, 'exa-key.json'))
    expect(isAbsolute(options.exaKeyFile)).toBe(true)
    const keys = hub.registerPreferences.mock.calls[0]?.[2] as ExaKey
    await expect(keys.saved()).resolves.toBe(false)
    await keys.save('  exa-secret  ')
    expect(JSON.parse(readFileSync(join(dir, 'exa-key.json'), 'utf8'))).toEqual({ key: 'exa-secret' })
    await expect(keys.saved()).resolves.toBe(true)
    await keys.remove()
    await expect(keys.saved()).resolves.toBe(false)
  })

  it('rejects a save it cannot write and leaves the previous choice applied and readable', async () => {
    const dir = tempUserData()
    mkdirSync(join(dir, 'startup.json'))
    await bootConnected()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(true)]])
    hub.login.mockClear()

    await expect(startupSource().set(false)).rejects.toThrow()

    expect(hub.login).not.toHaveBeenCalled()
    await expect(startupSource().get()).resolves.toBe(true)
  })
})
