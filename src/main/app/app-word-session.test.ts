// Exercise the Electron startup boundary without launching Word, processes, or real registry commands.
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { boot, currentLogin, hubState, legacyLogin, settle } from './app-lifecycle.test.helpers'

/** The shared mocked-Electron state of these tests. */
const hub = hubState()

/** The legacy startup entry an earlier hub left under Electron's default name. */
const LEGACY_LOGIN = legacyLogin()

/** Deliver the module switch's public readiness notification. */
function moduleChanged(): void {
  const options = hub.createModules.mock.calls[0]?.[0] as { onChange: () => void }
  options.onChange()
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  hub.reset()
  vi.stubGlobal('process', { ...process, resourcesPath: 'isolated-resources' })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Word loader lifecycle', () => {
  it('waits for module resolution before deciding loader and Windows startup state', async () => {
    await boot()

    expect(hub.word.status).not.toHaveBeenCalled()
    expect(hub.session.start).not.toHaveBeenCalled()
    expect(hub.session.stop).not.toHaveBeenCalled()
    expect(hub.login).toHaveBeenCalledExactlyOnceWith(LEGACY_LOGIN)

    hub.release()
    await settle()

    expect(hub.word.sync).toHaveBeenCalledOnce()
    expect(hub.word.status).toHaveBeenCalledOnce()
    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.session.stop).not.toHaveBeenCalled()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(true)]])
  })

  it.each(['pending', 'rejected'])('restores the loader even when server startup is %s', async (state) => {
    const error = new Error('server unavailable')
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await boot()
    const server = hub.createServer.mock.results[0]?.value as {
      start: ReturnType<typeof vi.fn<() => Promise<void>>>
    }
    server.start.mockImplementation(() =>
      state === 'rejected' ? Promise.reject(error) : new Promise<void>(() => undefined)
    )
    hub.release()
    await settle()

    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.session.stop).not.toHaveBeenCalled()
    expect(hub.login.mock.calls).toEqual([[LEGACY_LOGIN], [currentLogin(true)]])
    if (state === 'rejected') expect(log).toHaveBeenCalledWith('Could not start the local server:', error)
    else expect(log).not.toHaveBeenCalled()
  })

  it('rechecks the loader after a later module becomes ready', async () => {
    hub.word.status.mockResolvedValue({ available: false, addinRegistered: false })
    await boot()
    hub.release()
    await settle()
    expect(hub.session.start).not.toHaveBeenCalled()

    hub.word.status.mockResolvedValue({ available: true, addinRegistered: true })
    let finishSync: () => void = () => undefined
    hub.word.sync.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishSync = resolve
        })
    )
    moduleChanged()
    await settle()
    expect(hub.session.start).not.toHaveBeenCalled()
    finishSync()
    await settle()

    expect(hub.word.status).toHaveBeenCalledTimes(2)
    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: true, args: ['--background'] })
  })

  it.each([
    { action: 'connect' as const, registered: false, enabled: true },
    { action: 'disconnect' as const, registered: true, enabled: false }
  ])('does not let an older status result undo explicit $action', async ({ action, registered, enabled }) => {
    await boot()
    hub.release()
    await settle()
    hub.session.start.mockClear()
    hub.session.stop.mockClear()
    hub.login.mockClear()

    let finishStatus: (value: { available: boolean; addinRegistered: boolean }) => void = () => undefined
    hub.word.status.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishStatus = resolve
        })
    )
    moduleChanged()
    await settle()
    expect(hub.word.status).toHaveBeenCalledTimes(2)

    const word = hub.registerScreens.mock.calls[0]?.[3] as typeof hub.word
    await word[action]()
    finishStatus({ available: true, addinRegistered: registered })
    await settle()

    expect(hub.session.start).toHaveBeenCalledTimes(enabled ? 1 : 0)
    expect(hub.session.stop).toHaveBeenCalledTimes(enabled ? 0 : 1)
    // The initial status already applied the connection state; only turning it off writes the entry again.
    if (enabled) expect(hub.login).not.toHaveBeenCalled()
    else
      expect(hub.login).toHaveBeenCalledExactlyOnceWith({
        openAtLogin: false,
        args: ['--background']
      })
  })

  it('keeps an unregistered add-in disabled and preserves explicit connect and disconnect', async () => {
    hub.word.status.mockResolvedValue({ available: true, addinRegistered: false })
    await boot()
    hub.release()
    await settle()

    expect(hub.session.start).not.toHaveBeenCalled()
    expect(hub.session.stop).toHaveBeenCalledOnce()
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: false, args: ['--background'] })
    const word = hub.registerScreens.mock.calls[0]?.[3] as typeof hub.word
    await word.connect()
    expect(hub.word.connect).toHaveBeenCalledOnce()
    expect(hub.session.start).toHaveBeenCalledOnce()
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: true, args: ['--background'] })
    await word.disconnect()
    expect(hub.word.disconnect).toHaveBeenCalledOnce()
    expect(hub.session.stop).toHaveBeenCalledTimes(2)
    expect(hub.login).toHaveBeenLastCalledWith({ openAtLogin: false, args: ['--background'] })
  })
})

describe('Hub history', () => {
  it('records the version an installed hub starts with', async () => {
    await boot()

    expect(hub.recordHubVersion).toHaveBeenCalledExactlyOnceWith('1.1.0')
  })
})

describe('the dlexa executable', () => {
  it.each([
    { packaged: true, path: join('isolated-resources', 'dlexa', 'dlexa.exe') },
    { packaged: false, path: join('isolated-app', 'out', 'dlexa', 'dlexa.exe') }
  ])('tells the backend where the executable is (packaged: $packaged)', async ({ packaged, path }) => {
    hub.flags.isPackaged = packaged
    hub.triggers.add(path)
    await boot()

    const [options] = hub.createBackend.mock.calls[0] as unknown as [{ dlexaPath?: string }]
    expect(options.dlexaPath).toBe(path)
  })

  it('passes no path when the executable is not staged', async () => {
    await boot()

    const [options] = hub.createBackend.mock.calls[0] as unknown as [{ dlexaPath?: string }]
    expect(options.dlexaPath).toBeUndefined()
  })
})

describe('LanguageTool server', () => {
  /** What the main process passed when it created the backend. */
  function backendOptions() {
    return hub.createBackend.mock.calls[0] as unknown as [
      { onMessage: (message: unknown) => void; languageToolUrl: string }
    ]
  }

  it('tells the backend where it listens', async () => {
    await boot()

    expect(backendOptions()[0].languageToolUrl).toBe('http://127.0.0.1:41731')
  })

  it('starts the server when the backend says an analysis wants it, and for no other message', async () => {
    await boot()
    const { onMessage } = backendOptions()[0]

    onMessage({ type: 'other' })
    expect(hub.languageToolHost.want).not.toHaveBeenCalled()
    onMessage({ type: 'languagetool-wanted' })

    expect(hub.languageToolHost.want).toHaveBeenCalledOnce()
  })
})

describe('the local access', () => {
  it('logs the report of an address the backend could not listen on, and nothing else', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await boot()
    error.mockClear()
    const [{ onMessage }] = hub.createBackend.mock.calls[0] as unknown as [
      { onMessage: (m: unknown) => void }
    ]

    onMessage({ type: 'other' })
    expect(error).not.toHaveBeenCalled()
    onMessage({
      type: 'local-access-unavailable',
      address: '127.0.0.1',
      port: 41732,
      code: 'EADDRINUSE',
      message: 'cannot listen on http://127.0.0.1:41732: address in use'
    })

    expect(error).toHaveBeenCalledExactlyOnceWith(
      'local access unavailable: cannot listen on http://127.0.0.1:41732: address in use'
    )
  })
})

describe('the Word trigger document', () => {
  /** The trigger the module switch writes for module `id`, beside its stable manifest. */
  const triggerOf = (id: string) => join('isolated-hub', 'components', id, 'Stylistic.docx')

  it.each(['stylistic-word-addin', 'word-for-old-word'])(
    'is the one of %s when this Word gets that module',
    async (id) => {
      hub.word.moduleId.mockReturnValue(id)
      hub.triggers.add(triggerOf('stylistic-word-addin')).add(triggerOf('word-for-old-word'))
      await boot()

      expect(hub.sessionOptions.document?.()).toBe(triggerOf(id))
    }
  )

  it('gives Word the modules the installed components declare, then those of the catalog', async () => {
    await boot()

    expect(await hub.wordOptions.wordModules?.()).toEqual([
      { id: 'installed-one', kind: 'office-addin' },
      { id: 'catalog-one', kind: 'office-addin' }
    ])
  })
})
