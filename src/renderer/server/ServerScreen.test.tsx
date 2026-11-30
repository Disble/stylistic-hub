// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ServerStatus } from '../../shared/bridge'
import { fakeHub, RUNNING } from '../fake-hub'
import { ServerScreen } from './ServerScreen'

afterEach(cleanup)

/** A signed-in subscription provider. */
const CHATGPT = { id: 'openai-codex', name: 'ChatGPT', configured: true, authMethods: [] }
/** The model chosen for corrections. */
const SOL = { provider: 'openai-codex', id: 'gpt-5.6-sol', name: 'GPT-5.6 Sol' }

describe('ServerScreen', () => {
  it('shows the version, the address and that each service runs', async () => {
    window.hub = fakeHub()
    render(<ServerScreen onOpen={() => undefined} />)

    expect(await screen.findByText('Version 0.0.1')).toBeTruthy()
    const services = screen.getByRole('region', { name: 'Services' })
    const api = within(services).getByRole('article', { name: 'Analysis API' })
    expect(api.textContent).toContain('Running')
    expect(api.textContent).toContain('https://localhost:41730/api')
    expect(within(services).getByRole('article', { name: 'Database' }).textContent).toContain('Ready')
    expect(within(services).getByRole('article', { name: 'Word access' }).textContent).toContain('Secured')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('surfaces a server that keeps crashing, as it happens', async () => {
    let push: (status: ServerStatus) => void = () => undefined
    window.hub = fakeHub({ server: { onStatus: (listener) => ((push = listener), () => undefined) } })
    render(<ServerScreen onOpen={() => undefined} />)
    await screen.findByText('Version 0.0.1')

    act(() => push({ ...RUNNING, state: 'restarting', crashes: 3, lastExitCode: 1, restartInMs: 5000 }))

    expect(screen.getByRole('article', { name: 'Analysis API' }).textContent).toContain('Restarting')
    expect(screen.getByRole('article', { name: 'Database' }).textContent).toContain('Unavailable')
    expect(screen.getByRole('alert').textContent).toContain(
      'The server stopped unexpectedly 3 times since the hub opened (last exit code 1). Restarting in 5 s.'
    )
  })

  it('shows a rollback and its reason', async () => {
    const reason = 'Server 1.1.0 failed its health check; the hub went back to 1.0.0.'
    window.hub = fakeHub({
      server: { status: async () => ({ ...RUNNING, state: 'rolled-back', version: '1.0.0', reason }) }
    })
    render(<ServerScreen onOpen={() => undefined} />)

    expect(await screen.findByText('Version 1.0.0')).toBeTruthy()
    expect(screen.getByRole('article', { name: 'Analysis API' }).textContent).toContain('Rolled back')
    expect(screen.getByText(reason)).toBeTruthy()
  })

  it('keeps a past crash visible as a warning once the server runs again', async () => {
    window.hub = fakeHub({ server: { status: async () => ({ ...RUNNING, crashes: 1, lastExitCode: 9 }) } })
    render(<ServerScreen onOpen={() => undefined} />)

    expect((await screen.findByRole('alert')).textContent).toContain(
      'The server stopped unexpectedly 1 time since the hub opened (last exit code 9).'
    )
  })

  it('restarts the server on request', async () => {
    const restart = vi.fn(async () => undefined)
    window.hub = fakeHub({ server: { restart } })
    render(<ServerScreen onOpen={() => undefined} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Restart' }))

    await waitFor(() => expect(restart).toHaveBeenCalledOnce())
  })

  it('opens the logs folder, and says why when it cannot', async () => {
    const openLogs = vi.fn(async () => Promise.reject(new Error('Folder not found')))
    window.hub = fakeHub({ server: { openLogs } })
    render(<ServerScreen onOpen={() => undefined} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Open logs folder' }))

    expect(await screen.findByText('Folder not found')).toBeTruthy()
    expect(openLogs).toHaveBeenCalledOnce()
  })

  it('exports diagnostics and says where they are and that they include the logs', async () => {
    const exportDiagnostics = vi.fn(async () => 'C:\\Users\\me\\stylistic-diagnostics.zip')
    window.hub = fakeHub({ server: { exportDiagnostics } })
    render(<ServerScreen onOpen={() => undefined} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Export diagnostics' }))

    expect(
      await screen.findByText(
        'Diagnostics saved to C:\\Users\\me\\stylistic-diagnostics.zip. It includes the logs, which may hold excerpts of analyzed text; check it before attaching it to a report.'
      )
    ).toBeTruthy()
    expect(exportDiagnostics).toHaveBeenCalledOnce()
  })

  it('says nothing when the diagnostics save dialog is canceled', async () => {
    const exportDiagnostics = vi.fn(async () => undefined)
    window.hub = fakeHub({ server: { exportDiagnostics } })
    render(<ServerScreen onOpen={() => undefined} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Export diagnostics' }))

    await waitFor(() => expect(exportDiagnostics).toHaveBeenCalledOnce())
    expect(screen.queryByText(/Diagnostics saved/)).toBeNull()
  })

  it('logs suggestions Word could not find only once the user turns it on, saying it keeps text', async () => {
    const setLocateFailureLog = vi.fn(async () => undefined)
    window.hub = fakeHub({ server: { setLocateFailureLog } })
    render(<ServerScreen onOpen={() => undefined} />)
    const toggle = (await screen.findByRole('switch', {
      name: 'Log suggestions Word could not find'
    })) as HTMLInputElement
    expect(toggle.checked).toBe(false)
    expect(screen.getByText(/excerpts of the analyzed text/)).toBeTruthy()

    fireEvent.click(toggle)

    await waitFor(() => expect(toggle.checked).toBe(true))
    expect(setLocateFailureLog).toHaveBeenCalledWith(true)
  })

  it('shows the locate-failure log on when it was turned on before, and says why it could not change', async () => {
    window.hub = fakeHub({
      server: {
        locateFailureLog: async () => true,
        setLocateFailureLog: async () => Promise.reject(new Error('Disk full'))
      }
    })
    render(<ServerScreen onOpen={() => undefined} />)
    const toggle = (await screen.findByRole('switch', {
      name: 'Log suggestions Word could not find'
    })) as HTMLInputElement
    await waitFor(() => expect(toggle.checked).toBe(true))

    fireEvent.click(toggle)

    expect(await screen.findByText('Disk full')).toBeTruthy()
    expect(toggle.checked).toBe(true)
  })

  it('shows the AI provider in use and opens its screen', async () => {
    const onOpen = vi.fn()
    window.hub = fakeHub({ provider: { list: async () => [CHATGPT], getModel: async () => SOL } })
    render(<ServerScreen onOpen={onOpen} />)

    const provider = await screen.findByRole('region', { name: 'AI provider' })
    expect(await within(provider).findByText('GPT-5.6 Sol')).toBeTruthy()
    expect(provider.textContent).toContain('ChatGPT')
    fireEvent.click(within(provider).getByRole('button', { name: 'Change provider' }))

    expect(onOpen).toHaveBeenCalledWith('provider')
  })

  it('says when no AI provider is connected yet', async () => {
    window.hub = fakeHub()
    render(<ServerScreen onOpen={() => undefined} />)

    const provider = await screen.findByRole('region', { name: 'AI provider' })
    expect(await within(provider).findByText('No provider connected')).toBeTruthy()
    expect(within(provider).getByRole('button', { name: 'Connect a provider' })).toBeTruthy()
  })

  it('shows the channel of the server and of the hub, and sets a new one through the bridge', async () => {
    const setChannel = vi.fn(async () => undefined)
    window.hub = fakeHub({
      server: { channels: async () => ({ server: 'stable', hub: 'beta' }), setChannel }
    })
    render(<ServerScreen onOpen={() => undefined} />)
    const server = (await screen.findByLabelText('Server channel')) as HTMLSelectElement
    const hub = screen.getByLabelText('Hub channel') as HTMLSelectElement
    await waitFor(() => expect(hub.value).toBe('beta'))
    expect(server.value).toBe('stable')

    fireEvent.change(server, { target: { value: 'beta' } })
    fireEvent.change(hub, { target: { value: 'stable' } })

    await waitFor(() => expect(setChannel).toHaveBeenCalledTimes(2))
    expect(setChannel.mock.calls).toEqual([
      ['server', 'beta'],
      ['hub', 'stable']
    ])
    expect(server.value).toBe('beta')
  })

  it('says why a channel could not be set', async () => {
    const setChannel = vi.fn(async () => Promise.reject(new Error('Invalid channel')))
    window.hub = fakeHub({ server: { setChannel } })
    render(<ServerScreen onOpen={() => undefined} />)

    fireEvent.change(await screen.findByLabelText('Server channel'), { target: { value: 'beta' } })

    expect(await screen.findByText('Invalid channel')).toBeTruthy()
  })

  it('shows the runtime the hub runs on', async () => {
    window.hub = fakeHub()
    render(<ServerScreen onOpen={() => undefined} />)

    expect((await screen.findByRole('region', { name: 'This computer' })).textContent).toContain(
      'Electron 44.7.2 · Node 24.21.0'
    )
  })
})
