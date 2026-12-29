// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AgentConnection, DeveloperSwitches } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { NO_AGENT } from '../../fake-hub/fake-hub.constants'
import { useDeveloperSwitches } from '../use-developer-switches'
import { SettingsScreen } from './SettingsScreen'

afterEach(cleanup)

/** The screen as the app holds it: the switches come from the hook the app calls. */
function App() {
  return <SettingsScreen developer={useDeveloperSwitches()} />
}

/** The agent connection once an agent called at `at`. */
const calledAt = (at: Date): AgentConnection => ({ ...NO_AGENT, lastRequestAt: at.toISOString() })

/** A switch of the Developer section, by the name of its setting. */
const toggle = (name: string) => screen.findByRole('switch', { name })

/** Whether a switch is on. */
const isOn = (element: HTMLElement) => (element as HTMLInputElement).checked

describe('SettingsScreen', () => {
  beforeEach(() => {
    window.hub = fakeHub()
  })

  it('has a Settings page with a Developer section of two switches, both off by default, and no agent block', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Developer' })).toBeTruthy()
    expect(
      screen.getByText(/Tools to study how the corrector behaves\. Both are off by default\./)
    ).toBeTruthy()
    const metrics = await toggle('Metrics')
    const experiments = await toggle('Datasets and experiments')
    expect(isOn(metrics)).toBe(false)
    expect(isOn(experiments)).toBe(false)
    expect(screen.getByText('Usage, tokens and cost of your analyses.')).toBeTruthy()
    expect(
      screen.getByText(
        'Recorded analyses and the tests your agent runs on them, to compare a changed pipeline with what was saved.'
      )
    ).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Agent connection (MCP)' })).toBeNull()
    expect(screen.queryByText('Agent connected')).toBeNull()
  })

  it.each([
    ['Metrics', { metrics: true, experiments: false }],
    ['Datasets and experiments', { metrics: false, experiments: true }]
  ] as [string, DeveloperSwitches][])(
    'saves the %s switch, and a reload shows it as saved',
    async (name, saved) => {
      const first = render(<App />)
      fireEvent.click(await toggle(name))

      await waitFor(async () => expect(isOn(await toggle(name))).toBe(true))
      expect(await window.hub.developer.get()).toEqual(saved)
      first.unmount()
      render(<App />)

      await waitFor(async () => expect(isOn(await toggle(name))).toBe(true))
    }
  )

  it('puts a switch back and shows why when it cannot be saved', async () => {
    window.hub = fakeHub({
      developer: {
        set: async () => {
          throw new Error('The database is locked.')
        }
      }
    })
    render(<App />)

    fireEvent.click(await toggle('Metrics'))

    expect(await screen.findByText('The database is locked.')).toBeTruthy()
    expect(isOn(await toggle('Metrics'))).toBe(false)
  })

  it('has a Startup section whose Start with Windows switch is on by default', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { level: 2, name: 'Startup' })).toBeTruthy()
    await waitFor(async () => expect(isOn(await toggle('Start with Windows'))).toBe(true))
    expect(
      screen.getByText(
        'While Stylistic is connected to Word, the hub starts in the tray when you sign in to Windows, so Word finds it. The window does not open by itself.'
      )
    ).toBeTruthy()
  })

  it('has a Web search section that explains Exa searches and asks for no key by default', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { level: 2, name: 'Web search' })).toBeTruthy()
    expect(
      screen.getByText(
        'Web searches run only when you allow them for a question, and Exa receives the search text. A key of your own is optional and only lifts the free limit; without one, searches keep working.'
      )
    ).toBeTruthy()
    expect(await screen.findByLabelText('Exa API key')).toBeTruthy()
  })

  it('saves Start with Windows turned off, and a reload shows it off', async () => {
    const first = render(<App />)
    const startup = await toggle('Start with Windows')
    await waitFor(() => expect(isOn(startup)).toBe(true))
    fireEvent.click(startup)

    await waitFor(async () => expect(isOn(await toggle('Start with Windows'))).toBe(false))
    expect(await window.hub.startup.get()).toBe(false)
    first.unmount()
    render(<App />)

    await waitFor(async () => expect(isOn(await toggle('Start with Windows'))).toBe(false))
  })

  it('puts Start with Windows back and shows why when it cannot be saved', async () => {
    window.hub = fakeHub({
      startup: {
        set: async () => {
          throw new Error('The settings file is read-only.')
        }
      }
    })
    render(<App />)
    const startup = await toggle('Start with Windows')
    await waitFor(() => expect(isOn(startup)).toBe(true))

    fireEvent.click(startup)

    expect(await screen.findByText('The settings file is read-only.')).toBeTruthy()
    expect(isOn(await toggle('Start with Windows'))).toBe(true)
  })

  it('shows the agent connection once the datasets and experiments are on: the address to copy, the token file and No agent yet', async () => {
    window.hub = fakeHub({ developer: { get: async () => ({ metrics: false, experiments: true }) } })
    render(<App />)

    expect(await screen.findByRole('heading', { level: 2, name: 'Agent connection (MCP)' })).toBeTruthy()
    expect(await screen.findByText('No agent yet')).toBeTruthy()
    expect(screen.getByText('https://localhost:41730/api/v1/observability/mcp')).toBeTruthy()
    expect(screen.getByText('Server address')).toBeTruthy()
    expect(screen.getByText('Token file')).toBeTruthy()
    expect(screen.getByText(NO_AGENT.tokenFile)).toBeTruthy()
    expect(screen.queryByText('Agent connected')).toBeNull()
    expect(screen.queryByText(/Last request/)).toBeNull()
  })

  it('shows the agent block as soon as the switch is turned on, and takes it away when turned off', async () => {
    render(<App />)

    fireEvent.click(await toggle('Datasets and experiments'))
    expect(await screen.findByRole('heading', { name: 'Agent connection (MCP)' })).toBeTruthy()
    fireEvent.click(await toggle('Datasets and experiments'))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Agent connection (MCP)' })).toBeNull())
  })

  it('says Agent connected with the time of the last request when the backend saw one', async () => {
    window.hub = fakeHub({
      developer: {
        get: async () => ({ metrics: false, experiments: true }),
        agent: async () => calledAt(new Date(2026, 11, 19, 9, 5))
      }
    })
    render(<App />)

    expect(await screen.findByText('Agent connected')).toBeTruthy()
    expect(screen.getByText('Last request 09:05')).toBeTruthy()
    expect(screen.queryByText('No agent yet')).toBeNull()
  })

  it('refreshes the agent status while it is open', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    let connection = NO_AGENT
    window.hub = fakeHub({
      developer: { get: async () => ({ metrics: false, experiments: true }), agent: async () => connection }
    })
    render(<App />)
    expect(await screen.findByText('No agent yet')).toBeTruthy()

    connection = calledAt(new Date(2026, 11, 19, 18, 30))
    await act(async () => void (await vi.advanceTimersByTimeAsync(5000)))

    expect(await screen.findByText('Agent connected')).toBeTruthy()
    expect(screen.getByText('Last request 18:30')).toBeTruthy()
    vi.useRealTimers()
  })

  it('copies the MCP address', async () => {
    const written: string[] = []
    vi.stubGlobal('navigator', {
      clipboard: { writeText: (text: string) => (written.push(text), Promise.resolve()) }
    })
    window.hub = fakeHub({ developer: { get: async () => ({ metrics: false, experiments: true }) } })
    render(<App />)
    const address = await screen.findByText(NO_AGENT.address)

    fireEvent.click(within(address.parentElement!).getByRole('button', { name: 'Copy' }))

    await waitFor(() => expect(written).toEqual([NO_AGENT.address]))
    vi.unstubAllGlobals()
  })
})
