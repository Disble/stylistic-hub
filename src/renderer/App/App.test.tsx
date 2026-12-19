// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import type { HubUpdateStatus, Library } from '../../shared/bridge'
import { fakeHub } from '../fake-hub'
import { recordHub } from '../metrics/metrics-view/metrics-view.fixtures'

describe('App', () => {
  beforeEach(() => {
    window.hub = fakeHub()
  })

  afterEach(cleanup)

  it('opens on Home, with the Stylistic logo and the main navigation', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome to Stylistic' })).toBeTruthy()
    const navigation = screen.getByRole('navigation', { name: 'Main' })
    expect(within(navigation).getByRole('img', { name: 'Stylistic' })).toBeTruthy()
    const tabs = within(navigation).getAllByRole('tab')
    expect(tabs).toHaveLength(9)
    for (const [index, name] of [
      'Home',
      'Word',
      'Profiles',
      'Progress',
      'Metrics',
      'Workflow',
      'Provider',
      'Server',
      'Library'
    ].entries())
      expect(within(navigation).getByRole('tab', { name })).toBe(tabs[index])
    expect(screen.getByRole('tab', { name: 'Home', selected: true })).toBeTruthy()
  })

  it("splits the navigation in two: the writer's screens at the top, the setup and the record below a separator", () => {
    render(<App />)

    const navigation = screen.getByRole('navigation', { name: 'Main' })
    const separator = within(navigation).getByRole('separator')
    const before = (name: string) =>
      !!(
        within(navigation).getByRole('tab', { name }).compareDocumentPosition(separator) &
        Node.DOCUMENT_POSITION_FOLLOWING
      )
    expect(['Home', 'Word', 'Profiles', 'Progress'].every(before)).toBe(true)
    expect(['Metrics', 'Workflow', 'Provider', 'Server', 'Library'].some(before)).toBe(false)
  })

  it('goes from Progress to Metrics and back by their links', async () => {
    // A record with analyses: an empty period shows no charts in Metrics, and no link with them.
    recordHub()
    render(<App />)

    fireEvent.click(screen.getByRole('tab', { name: 'Progress' }))
    fireEvent.click(await screen.findByRole('button', { name: /is in Metrics/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Metrics' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Metrics', selected: true })).toBeTruthy()

    fireEvent.click(await screen.findByRole('button', { name: /is in Progress/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Progress' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Progress', selected: true })).toBeTruthy()
  })

  /** A Library whose hub card carries the given update status. */
  const libraryWith = (update: HubUpdateStatus): Library => ({
    firstRun: false,
    catalog: true,
    components: [
      {
        id: 'stylistic-hub',
        kind: 'hub',
        installed: '1.0.0',
        requested: false,
        channel: 'stable',
        available: null,
        offers: { stable: null, beta: null },
        history: [],
        update
      }
    ]
  })

  it('shows no dot on the Library item while the hub update is still downloading', async () => {
    window.hub = fakeHub({
      library: { list: async () => libraryWith({ state: 'downloading', version: '2.0.0' }) }
    })
    render(<App />)

    await screen.findByRole('heading', { level: 1, name: 'Welcome to Stylistic' })

    expect(screen.getByRole('tab', { name: 'Library' })).toBeTruthy()
    expect(screen.queryByRole('tab', { name: 'Library, update ready' })).toBeNull()
  })

  it('shows a dot on the Library item, named for it, while the hub update waits for a restart', async () => {
    window.hub = fakeHub({ library: { list: async () => libraryWith({ state: 'ready', version: '2.0.0' }) } })
    render(<App />)

    expect(await screen.findByRole('tab', { name: 'Library, update ready' })).toBeTruthy()
  })

  it.each([
    ['Word', 'Stylistic for Word'],
    ['Server', 'Local server'],
    ['Provider', 'AI provider'],
    ['Library', 'Library'],
    ['Profiles', 'Profiles'],
    ['Workflow', 'Workflow'],
    ['Progress', 'Progress'],
    ['Metrics', 'Metrics']
  ])('opens the %s screen from the navigation', async (tab, heading) => {
    render(<App />)

    fireEvent.click(screen.getByRole('tab', { name: tab }))

    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy()
  })

  /** The grids of cards on the current screen: the ones that lay their columns out with `repeat()`. */
  const cardGrids = () =>
    [...document.querySelectorAll('main *')]
      .map((element) => getComputedStyle(element).gridTemplateColumns)
      .filter((columns) => columns.startsWith('repeat('))

  it.each([
    ['Home', 'Welcome to Stylistic'],
    ['Word', 'Stylistic for Word'],
    ['Server', 'Local server'],
    ['Provider', 'AI provider'],
    ['Library', 'Library']
  ])('lets the %s screen use the whole width of the window, with no empty columns', async (tab, heading) => {
    render(<App />)

    fireEvent.click(screen.getByRole('tab', { name: tab }))
    await screen.findByRole('heading', { level: 1, name: heading })

    const content = document.querySelector('main')?.firstElementChild
    // No max width: unset ('' in happy-dom) or 'none'.
    expect(['', 'none']).toContain(content && getComputedStyle(content).maxWidth)
    await vi.waitFor(() => {
      for (const columns of cardGrids()) expect(columns).not.toContain('auto-fill')
    })
  })

  it('stretches the Home cards across the row instead of leaving empty columns', async () => {
    render(<App />)

    await screen.findByRole('heading', { level: 1, name: 'Welcome to Stylistic' })

    expect(cardGrids()).toContain('repeat(auto-fit, minmax(300px, 1fr))')
  })

  it('opens a component screen from its Home card', async () => {
    render(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Manage server' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Local server' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Server', selected: true })).toBeTruthy()
  })

  /** A pipeline whose two AI steps run different models. */
  const MIXED = {
    schemaVersion: 1,
    fastMode: false,
    steps: ['a', 'b'].map((id, order) => ({
      id,
      group: 'analysis',
      order,
      fixed: false,
      usesModel: true,
      title: `Step ${id}`,
      summary: '',
      description: '',
      available: true,
      model: { chosen: null, effective: `p/${id}`, fallback: false },
      options: []
    }))
  }

  it('goes from the Workflow summary to AI provider', async () => {
    window.hub = fakeHub({ pipeline: { get: async () => MIXED } })
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'Workflow' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Use one model for all steps' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'AI provider' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Provider', selected: true })).toBeTruthy()
  })

  it('goes from the AI provider breakdown to the Workflow screen', async () => {
    window.hub = fakeHub({ pipeline: { get: async () => MIXED } })
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'Provider' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Change one step in Workflow' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Workflow' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Workflow', selected: true })).toBeTruthy()
  })

  it('keeps popups from covering the window: their layer takes none of the window layout', async () => {
    window.hub = fakeHub({
      provider: {
        list: async () => [{ id: 'openai', name: 'OpenAI', configured: true, authMethods: [] }],
        listModels: async () => [{ provider: 'openai', id: 'gpt-5', name: 'GPT-5' }]
      }
    })
    render(<App />)
    fireEvent.click(screen.getByRole('tab', { name: 'Provider' }))
    fireEvent.click(await screen.findByRole('combobox', { name: 'Model for every AI step' }))
    await screen.findByRole('option', { name: 'GPT-5', hidden: true })

    const shell = screen.getByRole('navigation', { name: 'Main' }).parentElement!
    const layers = [...document.body.children].filter((node) => node.querySelector('[role=listbox]'))
    expect(layers.length).toBeGreaterThan(0)
    for (const layer of layers) {
      expect(layer.contains(shell)).toBe(false)
      expect(getComputedStyle(layer).height).not.toBe(getComputedStyle(shell).height)
      expect(getComputedStyle(layer).display).not.toBe('flex')
    }
  })
})
