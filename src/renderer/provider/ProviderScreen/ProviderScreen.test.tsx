// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FastModeState, HubBridge, ModelSummary, ProviderSummary } from '../../../shared/bridge'
import type { LoginEvent } from '../../../shared/login/login'
import { fakeHub } from '../../fake-hub'
import { ProviderScreen } from './ProviderScreen'

/** Providers the fake bridge reports. */
let providers: ProviderSummary[]
/** Models the fake bridge reports. */
let models: ModelSummary[]
/** The fake bridge's provider API. */
let api: HubBridge['provider']
/** What the fake server says about the fast mode; undefined is a server from before the switch. */
let fastMode: FastModeState | undefined
/** The chosen model Pi no longer offers, if any. */
let retired: { provider: string; id: string } | undefined
/** Pushes a login event to the screen, as the main process would. */
let emit: (event: LoginEvent) => void

beforeEach(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
  providers = [
    {
      id: 'openai-codex',
      name: 'ChatGPT Plus/Pro',
      configured: false,
      authMethods: [{ type: 'oauth', label: 'ChatGPT' }]
    },
    {
      id: 'anthropic',
      name: 'Anthropic',
      configured: true,
      credential: 'oauth',
      authMethods: [
        { type: 'oauth', label: 'Claude Pro/Max' },
        { type: 'api_key', label: 'Anthropic API key' }
      ]
    },
    { id: 'groq', name: 'Groq', configured: false, authMethods: [{ type: 'api_key', label: 'Groq API key' }] }
  ]
  models = [
    { provider: 'anthropic', id: 'claude-a', name: 'Claude A' },
    { provider: 'anthropic', id: 'claude-b', name: 'Claude B' }
  ]
  fastMode = { enabled: false, supported: true, model: 'anthropic/claude-a' }
  retired = undefined
  const listeners = new Set<(event: LoginEvent) => void>()
  emit = (event) => act(() => listeners.forEach((l) => l(event)))
  api = {
    list: vi.fn(async () => providers),
    listModels: vi.fn(async () => models),
    getModel: vi.fn(async () => models[0]),
    getRetiredModel: vi.fn(async () => retired),
    setModel: vi.fn(async (provider: string, id: string) => ({ provider, id, name: id })),
    logout: vi.fn(async () => undefined),
    getLocal: vi.fn(async () => undefined),
    connectLocal: vi.fn(async (baseUrl: string) => ({ baseUrl, models: ['qwen3:8b', 'llama3.3'] })),
    checkLocal: vi.fn(async () => undefined),
    disconnectLocal: vi.fn(async () => undefined),
    getFastMode: vi.fn(async () => fastMode),
    setFastMode: vi.fn(async (enabled: boolean) => (fastMode = { ...(fastMode as FastModeState), enabled })),
    startLogin: vi.fn(async () => 'l1'),
    answerPrompt: vi.fn(async () => undefined),
    cancelLogin: vi.fn(async () => undefined),
    onLoginEvent: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
  // The same object, not a copy: tests swap its methods after the screen mounts.
  window.hub = { ...fakeHub(), provider: api }
})

afterEach(cleanup)

/** The warning for a chosen model Pi no longer offers. */
const RETIRED =
  'Pi no longer offers openai/o4-mini, the model you chose. Choose another model for corrections.'

/** The privacy notice (odd/tasks/readiness.md S1); the add-in team gets the same sentence for the task pane. */
const PRIVACY =
  'The text you analyze and the document’s style profile go only to the providers your AI steps use; the hub sends nothing else anywhere (no telemetry).'

/** The line under the fast-mode switch for a model with a fast tier. */
const FAST_SUPPORTED = 'Turning it on makes answers faster, but the provider charges about double for them.'
/** The line under the switch for a model without a fast tier. */
const FAST_UNSUPPORTED = 'The current model has no fast mode.'

/** The model combobox. */
const modelBox = () => screen.getByRole('combobox', { name: 'Model for every AI step' }) as HTMLInputElement

/** Opens the model list and picks a model by its name. */
function chooseModel(name: string) {
  fireEvent.click(modelBox())
  fireEvent.click(screen.getByRole('option', { name }))
}

/** Renders the screen and waits for its first load. */
async function renderScreen() {
  render(<ProviderScreen />)
  await screen.findByText('ChatGPT Plus/Pro')
}

describe('ProviderScreen', () => {
  it('says what leaves this computer and where it goes', async () => {
    await renderScreen()

    expect(screen.getByText(PRIVACY)).toBeTruthy()
  })

  it('lists subscription sign-ins with their state', async () => {
    await renderScreen()

    const chatgpt = screen.getByRole('listitem', { name: 'ChatGPT Plus/Pro' })
    const anthropic = screen.getByRole('listitem', { name: 'Anthropic' })

    expect(within(chatgpt).getByRole('button', { name: 'Sign in' })).toBeTruthy()
    expect(within(anthropic).getByText('Connected')).toBeTruthy()
    expect(screen.queryByRole('listitem', { name: 'Groq' })).toBeNull()
  })

  it('marks a subscription sign-in that expired and offers to sign in again', async () => {
    providers = providers.map((p) =>
      p.id === 'anthropic' ? { ...p, authError: 'OAuth refresh failed for anthropic' } : p
    )
    await renderScreen()

    const anthropic = screen.getByRole('listitem', { name: 'Anthropic' })
    expect(within(anthropic).getByText('Sign-in expired')).toBeTruthy()
    expect(within(anthropic).queryByText('Connected')).toBeNull()
    fireEvent.click(within(anthropic).getByRole('button', { name: 'Sign in again' }))

    await waitFor(() => expect(api.startLogin).toHaveBeenCalledWith('anthropic', 'oauth'))
  })

  it('shows the chosen model and stores a new choice', async () => {
    await renderScreen()
    await waitFor(() => expect(modelBox().value).toBe('Claude A'))

    chooseModel('Claude B')

    await waitFor(() => expect(api.setModel).toHaveBeenCalledWith('anthropic', 'claude-b'))
  })

  it('says the chosen model is no longer offered and asks for another one', async () => {
    retired = { provider: 'openai', id: 'o4-mini' }
    api.getModel = vi.fn(async () => undefined)
    await renderScreen()

    expect(await screen.findByText(RETIRED)).toBeTruthy()
  })

  it('says nothing about a retired model while the chosen one is offered', async () => {
    await renderScreen()
    await waitFor(() => expect(api.getRetiredModel).toHaveBeenCalled())

    expect(screen.queryByText(RETIRED)).toBeNull()
  })

  it('asks to sign in first when no model is available', async () => {
    models = []
    await renderScreen()

    expect(await screen.findByText('Sign in to a provider to choose a model.')).toBeTruthy()
  })

  it('signs in with a subscription through the dialog and refreshes when it is done', async () => {
    await renderScreen()

    fireEvent.click(
      within(screen.getByRole('listitem', { name: 'ChatGPT Plus/Pro' })).getByRole('button', {
        name: 'Sign in'
      })
    )
    await waitFor(() => expect(api.startLogin).toHaveBeenCalledWith('openai-codex', 'oauth'))
    emit({
      loginId: 'l1',
      providerId: 'openai-codex',
      type: 'login-notice',
      notice: { type: 'auth_url', url: 'https://auth.test/x' }
    })

    const dialog = await screen.findByRole('dialog', { name: 'Sign in to ChatGPT Plus/Pro' })
    // Fluent's focus manager can still hold the dialog aria-hidden on a loaded machine: look past it.
    expect(
      within(dialog).getByRole('link', { name: 'Open the sign-in page', hidden: true }).getAttribute('href')
    ).toBe('https://auth.test/x')

    providers = providers.map((p) =>
      p.id === 'openai-codex' ? { ...p, configured: true, credential: 'oauth' } : p
    )
    emit({ loginId: 'l1', providerId: 'openai-codex', type: 'login-done' })

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    // The list reloads after the dialog closes. Fluent's focus manager lifts the page's aria-hidden on a
    // timer of its own, which a loaded machine can delay past the wait, so look past it.
    await waitFor(() =>
      expect(
        within(screen.getByRole('listitem', { name: 'ChatGPT Plus/Pro', hidden: true })).getByText(
          'Connected'
        )
      ).toBeTruthy()
    )
  })

  it('answers a secret prompt and a choice prompt', async () => {
    await renderScreen()
    fireEvent.change(screen.getByLabelText('Provider'), { target: { value: 'groq' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in with an API key' }))
    await waitFor(() => expect(api.startLogin).toHaveBeenCalledWith('groq', 'api_key'))

    emit({
      loginId: 'l1',
      providerId: 'groq',
      type: 'login-prompt',
      promptId: 'p1',
      prompt: { type: 'secret', message: 'Groq API key' }
    })
    const key = await screen.findByLabelText('Groq API key')
    expect(key.getAttribute('type')).toBe('password')
    fireEvent.change(key, { target: { value: 'gsk-1' } })
    // Swapping the prompt drops focus outside the dialog, and tabster lifts its aria-hidden on a timer of its
    // own that a loaded machine delays past the query, so look past it (like the subscription test above).
    fireEvent.click(await screen.findByRole('button', { name: 'Continue', hidden: true }))
    await waitFor(() => expect(api.answerPrompt).toHaveBeenCalledWith('l1', 'p1', 'gsk-1'))

    emit({ loginId: 'l1', providerId: 'groq', type: 'login-prompt-closed', promptId: 'p1' })
    emit({
      loginId: 'l1',
      providerId: 'groq',
      type: 'login-prompt',
      promptId: 'p2',
      prompt: {
        type: 'select',
        message: 'Region',
        options: [
          { id: 'eu', label: 'Europe' },
          { id: 'us', label: 'United States' }
        ]
      }
    })
    fireEvent.click(await screen.findByLabelText('United States'))
    fireEvent.click(await screen.findByRole('button', { name: 'Continue', hidden: true }))

    await waitFor(() => expect(api.answerPrompt).toHaveBeenCalledWith('l1', 'p2', 'us'))
  })

  it('shows a device code to type on the provider page', async () => {
    await renderScreen()
    fireEvent.click(
      within(screen.getByRole('listitem', { name: 'ChatGPT Plus/Pro' })).getByRole('button', {
        name: 'Sign in'
      })
    )
    await waitFor(() => expect(api.startLogin).toHaveBeenCalled())

    emit({
      loginId: 'l1',
      providerId: 'openai-codex',
      type: 'login-notice',
      notice: { type: 'device_code', userCode: 'ABCD-1234', verificationUri: 'https://device.test' }
    })

    expect(await screen.findByText('ABCD-1234')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'https://device.test' })).toBeTruthy()
  })

  it('shows why a sign-in failed and cancels a running one', async () => {
    await renderScreen()
    fireEvent.click(
      within(screen.getByRole('listitem', { name: 'ChatGPT Plus/Pro' })).getByRole('button', {
        name: 'Sign in'
      })
    )
    await waitFor(() => expect(api.startLogin).toHaveBeenCalled())
    emit({
      loginId: 'l1',
      providerId: 'openai-codex',
      type: 'login-notice',
      notice: { type: 'progress', message: 'Waiting for the browser' }
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(api.cancelLogin).toHaveBeenCalledWith('l1'))

    emit({
      loginId: 'l1',
      providerId: 'openai-codex',
      type: 'login-failed',
      message: 'Token exchange failed',
      cancelled: false
    })
    expect(await screen.findByText('Token exchange failed')).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: 'Close', hidden: true }))
    await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull())
  })

  it('signs out of a connected provider', async () => {
    await renderScreen()

    fireEvent.click(
      within(screen.getByRole('listitem', { name: 'Anthropic' })).getByRole('button', { name: 'Sign out' })
    )

    await waitFor(() => expect(api.logout).toHaveBeenCalledWith('anthropic'))
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2))
  })

  it('lists the saved API keys with their state and signs out of one', async () => {
    providers = providers.map((p) =>
      p.id === 'groq' ? { ...p, configured: true, credential: 'api_key' } : p
    )
    await renderScreen()
    const card = within(screen.getByRole('article', { name: 'Use an API key' }))

    const groq = within(card.getByRole('listitem', { name: 'Groq' }))
    expect(groq.getByText('Key saved')).toBeTruthy()
    // The keys pile up below the selector, so a new one never moves it.
    const order = card.getByLabelText('Provider').compareDocumentPosition(card.getByRole('list'))
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Anthropic is connected with a subscription, not with a key.
    expect(card.queryByRole('listitem', { name: 'Anthropic' })).toBeNull()
    fireEvent.click(groq.getByRole('button', { name: 'Sign out' }))

    await waitFor(() => expect(api.logout).toHaveBeenCalledWith('groq'))
  })

  it('does not show an API key as a connected subscription', async () => {
    providers = providers.map((p) => (p.id === 'anthropic' ? { ...p, credential: 'api_key' } : p))
    await renderScreen()

    const subscriptions = within(screen.getByRole('article', { name: 'Sign in with a subscription' }))
    const anthropic = within(subscriptions.getByRole('listitem', { name: 'Anthropic' }))
    expect(anthropic.queryByText('Connected')).toBeNull()
    expect(anthropic.getByRole('button', { name: 'Sign in' })).toBeTruthy()
  })

  it('does not list the local model server among the API keys', async () => {
    // Pi counts the connected local server as a provider with a key (local-model.ts writes a placeholder).
    providers = [
      ...providers,
      {
        id: 'local',
        name: 'Local model',
        configured: true,
        credential: 'api_key',
        authMethods: [{ type: 'api_key', label: 'API key' }]
      }
    ]
    await renderScreen()

    const card = within(screen.getByRole('article', { name: 'Use an API key' }))
    expect(card.queryByRole('listitem', { name: 'Local model' })).toBeNull()
    expect(card.queryByRole('option', { name: 'Local model' })).toBeNull()
  })

  it('says when no API key is saved', async () => {
    await renderScreen()

    expect(screen.getByText('No API keys saved.')).toBeTruthy()
  })

  it('shows that the local model server answers', async () => {
    api.getLocal = vi.fn(async () => ({ baseUrl: 'http://localhost:11434/v1', models: ['qwen3:8b'] }))
    await renderScreen()

    const card = within(screen.getByRole('article', { name: 'Local model' }))
    expect(await card.findByText('Connected')).toBeTruthy()
  })

  it('shows that the local model server does not answer, and why', async () => {
    api.getLocal = vi.fn(async () => ({ baseUrl: 'http://localhost:11434/v1', models: ['qwen3:8b'] }))
    api.checkLocal = vi.fn(async () => 'Could not reach http://localhost:11434/v1.')
    await renderScreen()

    const card = within(screen.getByRole('article', { name: 'Local model' }))
    expect(await card.findByText('Not responding')).toBeTruthy()
    expect(card.getByText('Could not reach http://localhost:11434/v1.')).toBeTruthy()
    expect(card.queryByText('Connected')).toBeNull()
  })

  it('shows the links of an information notice', async () => {
    await renderScreen()
    fireEvent.click(
      within(screen.getByRole('listitem', { name: 'ChatGPT Plus/Pro' })).getByRole('button', {
        name: 'Sign in'
      })
    )
    await waitFor(() => expect(api.startLogin).toHaveBeenCalled())

    emit({
      loginId: 'l1',
      providerId: 'openai-codex',
      type: 'login-notice',
      notice: {
        type: 'info',
        message: 'Create a key first.',
        links: [{ url: 'https://keys.test', label: 'Key page' }]
      }
    })

    expect((await screen.findByRole('link', { name: 'Key page' })).getAttribute('href')).toBe(
      'https://keys.test'
    )
  })

  it('shows why an action failed', async () => {
    api.setModel = vi.fn(async () => {
      throw new Error('Model anthropic/claude-b is not available')
    })
    await renderScreen()
    await waitFor(() => expect(modelBox().value).toBe('Claude A'))

    chooseModel('Claude B')

    expect(await screen.findByText('Model anthropic/claude-b is not available')).toBeTruthy()
  })

  it('shows the fast mode off by default, and says turning it on costs more for faster answers', async () => {
    await renderScreen()

    const toggle = (await screen.findByRole('switch', { name: 'Fast mode' })) as HTMLInputElement

    expect(toggle.checked).toBe(false)
    expect(screen.getByText(FAST_SUPPORTED)).toBeTruthy()
  })

  it('says the current model has no fast mode when it has none', async () => {
    fastMode = { enabled: false, supported: false, model: 'groq/llama' }
    await renderScreen()

    expect(await screen.findByText(FAST_UNSUPPORTED)).toBeTruthy()
    expect(screen.queryByText(FAST_SUPPORTED)).toBeNull()
  })

  it('shows no switch on a server from before the fast mode', async () => {
    fastMode = undefined
    await renderScreen()
    await waitFor(() => expect(api.getFastMode).toHaveBeenCalled())

    expect(screen.queryByRole('switch', { name: 'Fast mode' })).toBeNull()
  })

  it('saves the switch when it is toggled', async () => {
    await renderScreen()

    fireEvent.click(await screen.findByRole('switch', { name: 'Fast mode' }))

    await waitFor(() => expect(api.setFastMode).toHaveBeenCalledWith(true))
    await waitFor(() =>
      expect((screen.getByRole('switch', { name: 'Fast mode' }) as HTMLInputElement).checked).toBe(true)
    )
  })

  it('keeps the switch as saved when an answer asked for before the save arrives after it', async () => {
    await renderScreen()
    await waitFor(() => expect(modelBox().value).toBe('Claude A'))
    const toggle = async () => (await screen.findByRole('switch', { name: 'Fast mode' })) as HTMLInputElement
    await toggle()
    let answerLate = () => {}
    const before = fastMode
    const late = new Promise<FastModeState | undefined>((resolve) => (answerLate = () => resolve(before)))
    const asked = vi.fn(() => late)
    api.getFastMode = vi.fn(async () => fastMode).mockImplementationOnce(asked)

    chooseModel('Claude B')
    await waitFor(() => expect(asked).toHaveBeenCalled())
    fireEvent.click(await toggle())
    await waitFor(() => expect(api.setFastMode).toHaveBeenCalledWith(true))
    await act(async () => {
      answerLate()
      await late
    })

    expect((await toggle()).checked).toBe(true)
  })

  it('puts the switch back and shows why when saving fails', async () => {
    api.setFastMode = vi.fn(async () => {
      throw new Error('The hub server could not be reached (ECONNREFUSED).')
    })
    await renderScreen()

    fireEvent.click(await screen.findByRole('switch', { name: 'Fast mode' }))

    expect(await screen.findByText('The hub server could not be reached (ECONNREFUSED).')).toBeTruthy()
    expect((screen.getByRole('switch', { name: 'Fast mode' }) as HTMLInputElement).checked).toBe(false)
  })

  it('asks the fast mode again after the model changes, because support depends on the model', async () => {
    await renderScreen()
    await screen.findByText(FAST_SUPPORTED)
    fastMode = { enabled: false, supported: false, model: 'anthropic/claude-b' }

    chooseModel('Claude B')

    expect(await screen.findByText(FAST_UNSUPPORTED)).toBeTruthy()
  })

  it('connects a local model server and lists its models', async () => {
    await renderScreen()
    const local = screen.getByRole('article', { name: 'Local model' })
    const address = within(local).getByLabelText('Server address') as HTMLInputElement
    expect(address.value).toBe('http://localhost:11434/v1')

    fireEvent.change(address, { target: { value: 'http://localhost:1234/v1' } })
    fireEvent.click(within(local).getByRole('button', { name: 'Connect' }))

    await waitFor(() => expect(api.connectLocal).toHaveBeenCalledWith('http://localhost:1234/v1'))
    expect(await within(local).findByText('http://localhost:1234/v1 · 2 models')).toBeTruthy()
    await waitFor(() => expect(api.listModels).toHaveBeenCalledTimes(2))
  })

  it('shows why a local model server could not be connected', async () => {
    api.connectLocal = vi.fn(async () => {
      throw new Error('Could not reach http://localhost:11434/v1. Is the model server running?')
    })
    await renderScreen()
    const local = screen.getByRole('article', { name: 'Local model' })

    fireEvent.click(within(local).getByRole('button', { name: 'Connect' }))

    expect(await within(local).findByText(/Is the model server running\?/)).toBeTruthy()
  })

  it('disconnects the local model server', async () => {
    api.getLocal = vi.fn(async () => ({ baseUrl: 'http://localhost:11434/v1', models: ['qwen3:8b'] }))
    await renderScreen()
    const local = screen.getByRole('article', { name: 'Local model' })
    expect(await within(local).findByText('http://localhost:11434/v1 · 1 model')).toBeTruthy()

    fireEvent.click(within(local).getByRole('button', { name: 'Disconnect' }))

    await waitFor(() => expect(api.disconnectLocal).toHaveBeenCalledOnce())
    expect(await within(local).findByRole('button', { name: 'Connect' })).toBeTruthy()
  })
})
