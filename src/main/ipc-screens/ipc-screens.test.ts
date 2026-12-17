import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { HubBridge } from '../../shared/bridge'

/** Electron stand-ins: the registered handlers, and what the dialogs and the shell were asked. */
const electron = vi.hoisted(() => ({
  channels: new Map<string, (...args: unknown[]) => unknown>(),
  openPath: vi.fn<(path: string) => Promise<string>>(),
  showSaveDialog: vi.fn(),
  fromWebContents: vi.fn()
}))
/** The folder the diagnostics export asks for. */
const exported = vi.hoisted(() => ({ choose: undefined as undefined | (() => Promise<string | undefined>) }))

vi.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) =>
      electron.channels.set(channel, handler)
  },
  BrowserWindow: { fromWebContents: electron.fromWebContents },
  dialog: { showSaveDialog: electron.showSaveDialog },
  shell: { openPath: electron.openPath }
}))
vi.mock('node:fs/promises', () => ({ mkdir: vi.fn(async () => undefined) }))
vi.mock('../diagnostics', () => ({
  exportDiagnostics: async (sources: { choosePath: () => Promise<string | undefined> }) => {
    exported.choose = sources.choosePath
    return 'exported.zip'
  }
}))

import { registerScreenIpc } from './ipc-screens'

/** Calls the handler registered for `channel` the way Electron does, with an event first. */
function invoke(channel: string, ...args: unknown[]): unknown {
  return electron.channels.get(channel)?.({ sender: {} }, ...args)
}

/** Registers the screens over recording fakes; `restartAllowed` is passed only when given. */
function register(restartAllowed?: () => boolean, withObsidian = true) {
  const calls: unknown[][] = []
  const record =
    (name: string, answer?: unknown) =>
    (...args: unknown[]) => {
      calls.push([name, ...args])
      return answer
    }
  const profiles = { list: record('profiles.list', ['listed']) } as unknown as HubBridge['profiles']
  registerScreenIpc(
    { get: record('server.get', 'status'), restartRequested: record('server.restartRequested') } as never,
    { restart: record('backend.restart') } as never,
    'C:/logs',
    {
      status: record('word.status', 'w'),
      connect: record('word.connect'),
      disconnect: record('word.disconnect')
    } as never,
    { get: record('channels.get', 'c'), set: record('channels.set', 's') } as never,
    { logsDir: 'C:/logs' } as never,
    {
      list: record('library.list', 'l'),
      install: record('library.install'),
      uninstall: record('library.uninstall'),
      check: record('library.check'),
      restart: record('library.restart')
    } as never,
    profiles,
    restartAllowed,
    withObsidian
      ? ({
          vaults: record('obsidian.vaults', ['v']),
          install: record('obsidian.install'),
          remove: record('obsidian.remove')
        } as never)
      : undefined
  )
  return calls
}

beforeEach(() => {
  electron.channels.clear()
  electron.openPath.mockReset()
  electron.showSaveDialog.mockReset()
  electron.fromWebContents.mockReset()
})

describe('registerScreenIpc', () => {
  it('serves the profiles area beside the other screens', async () => {
    register()

    expect(await invoke('hub:profiles:list')).toEqual(['listed'])
  })

  it('answers the server, channel, library and Word calls with the services', async () => {
    const calls = register()

    expect(invoke('hub:server:status')).toBe('status')
    expect(invoke('hub:server:channels')).toBe('c')
    expect(invoke('hub:server:set-channel', 'server', 'beta')).toBe('s')
    expect(invoke('hub:library:list')).toBe('l')
    invoke('hub:library:install', 'm')
    invoke('hub:library:uninstall', 'm')
    invoke('hub:library:check')
    invoke('hub:library:restart')
    expect(invoke('hub:word:status')).toBe('w')
    invoke('hub:word:connect')
    invoke('hub:word:disconnect')

    expect(calls.map((call) => call.join(' '))).toEqual([
      'server.get',
      'channels.get',
      'channels.set server beta',
      'library.list',
      'library.install m',
      'library.uninstall m',
      'library.check',
      'library.restart',
      'word.status',
      'word.connect',
      'word.disconnect'
    ])
  })

  it('answers the Obsidian vault calls with the vault installer, and only for text arguments', async () => {
    const calls = register()

    expect(invoke('hub:obsidian:vaults', 'stylistic-obsidian')).toEqual(['v'])
    invoke('hub:obsidian:install', 'stylistic-obsidian', 'C:/vaults/novel')
    invoke('hub:obsidian:remove', 'stylistic-obsidian', 'C:/vaults/novel')
    expect(() => invoke('hub:obsidian:install', 'stylistic-obsidian', { path: 'C:/vaults/novel' })).toThrow(
      'must be text'
    )

    expect(calls.map((call) => call.join(' '))).toEqual([
      'obsidian.vaults stylistic-obsidian',
      'obsidian.install stylistic-obsidian C:/vaults/novel',
      'obsidian.remove stylistic-obsidian C:/vaults/novel'
    ])
  })

  it('restarts the server and counts it as requested, unless a restart is not allowed', () => {
    const allowed = register()
    invoke('hub:server:restart')
    expect(allowed).toEqual([['server.restartRequested'], ['backend.restart']])

    electron.channels.clear()
    const denied = register(() => false)
    invoke('hub:server:restart')
    expect(denied).toEqual([])
  })

  it('opens the logs folder, and rejects with the reason when it cannot', async () => {
    register()
    electron.openPath.mockResolvedValueOnce('')
    await expect(invoke('hub:server:open-logs')).resolves.toBeUndefined()
    expect(electron.openPath).toHaveBeenCalledWith('C:/logs')

    electron.openPath.mockResolvedValueOnce('no explorer')
    await expect(invoke('hub:server:open-logs')).rejects.toThrow('no explorer')
  })

  it('exports diagnostics, asking where to save as a zip', async () => {
    register()
    await expect(invoke('hub:server:export-diagnostics')).resolves.toBe('exported.zip')

    electron.fromWebContents.mockReturnValue(undefined)
    electron.showSaveDialog.mockResolvedValueOnce({ canceled: false, filePath: 'C:/x.zip' })
    await expect(exported.choose?.()).resolves.toBe('C:/x.zip')
    expect(electron.showSaveDialog).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultPath: 'stylistic-diagnostics.zip',
        filters: [{ name: 'Zip', extensions: ['zip'] }]
      })
    )

    electron.fromWebContents.mockReturnValue('window')
    electron.showSaveDialog.mockResolvedValueOnce({ canceled: true })
    await expect(exported.choose?.()).resolves.toBeUndefined()
    expect(electron.showSaveDialog).toHaveBeenLastCalledWith('window', expect.any(Object))
  })
})
