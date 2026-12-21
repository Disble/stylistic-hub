// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import type { HubUpdateStatus, Library, LibraryComponent } from '../../shared/bridge'
import { fakeHub } from '../fake-hub'
import { recordHub } from '../metrics/metrics-view/metrics-view.fixtures'
import { datasetsHub } from '../datasets/recorded-parts/recorded-parts.fixtures'
import { experimentOf, experimentsHub } from '../experiments/ExperimentsScreen/experiments-screen.fixtures'

/** A module installed at `installed`, or absent. */
const module = (
  id: string,
  installed: string | null,
  extra: Partial<LibraryComponent> = {}
): LibraryComponent => ({
  id,
  kind: 'module',
  installed,
  requested: false,
  channel: 'stable',
  available: '1.0.0',
  offers: { stable: '1.0.0', beta: '1.0.0' },
  history: [],
  ...extra
})

/** A Library holding `components`. */
const libraryOf = (...components: LibraryComponent[]): Library => ({
  firstRun: false,
  catalog: true,
  components
})

/** The Word module and the Obsidian plugin, both installed. */
const BOTH = libraryOf(module('stylistic-word-addin', '1.0.0'), module('stylistic-obsidian', '1.0.0'))

/** Which of the components' own screens the navigation shows, in order. */
const componentTabs = () =>
  ['Word', 'Obsidian'].filter((name) => screen.queryByRole('tab', { name, hidden: false }) !== null)

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})

describe('App', () => {
  beforeEach(() => {
    window.hub = fakeHub({ library: { list: async () => BOTH } })
  })

  afterEach(cleanup)

  it('opens on Home, with the Stylistic logo and the main navigation', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome to Stylistic' })).toBeTruthy()
    const navigation = screen.getByRole('navigation', { name: 'Main' })
    expect(within(navigation).getByRole('img', { name: 'Stylistic' })).toBeTruthy()
    await within(navigation).findByRole('tab', { name: 'Obsidian' })
    const tabs = within(navigation).getAllByRole('tab')
    expect(tabs).toHaveLength(10)
    for (const [index, name] of [
      'Home',
      'Word',
      'Obsidian',
      'Profiles',
      'Progress',
      'Workflow',
      'Provider',
      'Server',
      'Library',
      'Settings'
    ].entries())
      expect(within(navigation).getByRole('tab', { name })).toBe(tabs[index])
    expect(screen.getByRole('tab', { name: 'Home', selected: true })).toBeTruthy()
  })

  it("splits the navigation in two: the writer's screens at the top, the setup and the record below a separator", async () => {
    render(<App />)

    const navigation = screen.getByRole('navigation', { name: 'Main' })
    await within(navigation).findByRole('tab', { name: 'Obsidian' })
    const separator = within(navigation).getByRole('separator')
    const before = (name: string) =>
      !!(
        within(navigation).getByRole('tab', { name }).compareDocumentPosition(separator) &
        Node.DOCUMENT_POSITION_FOLLOWING
      )
    expect(['Home', 'Word', 'Obsidian', 'Profiles', 'Progress'].every(before)).toBe(true)
    expect(['Workflow', 'Provider', 'Server', 'Library', 'Settings'].some(before)).toBe(false)
  })

  it('puts Settings last in the setup group, and keeps Metrics out of the navigation until its switch is on', async () => {
    render(<App />)

    const navigation = screen.getByRole('navigation', { name: 'Main' })
    await within(navigation).findByRole('tab', { name: 'Obsidian' })
    expect(within(navigation).getAllByRole('tab').at(-1)).toBe(
      within(navigation).getByRole('tab', { name: 'Settings' })
    )
    expect(within(navigation).queryByRole('tab', { name: 'Metrics' })).toBeNull()
  })

  it('shows Metrics, where it was, once its switch is on', async () => {
    window.hub = fakeHub({
      library: { list: async () => BOTH },
      developer: { get: async () => ({ metrics: true, experiments: false }) }
    })
    render(<App />)

    const navigation = screen.getByRole('navigation', { name: 'Main' })
    const metrics = await within(navigation).findByRole('tab', { name: 'Metrics' })
    const tabs = within(navigation).getAllByRole('tab')
    expect(tabs[tabs.indexOf(metrics) - 1]).toBe(within(navigation).getByRole('tab', { name: 'Progress' }))
    expect(tabs[tabs.indexOf(metrics) + 1]).toBe(within(navigation).getByRole('tab', { name: 'Workflow' }))
  })

  it('keeps Datasets out of the navigation until its switch is on, then puts it right after Metrics and opens it', async () => {
    datasetsHub()
    window.hub.library.list = async () => BOTH
    render(<App />)
    const navigation = screen.getByRole('navigation', { name: 'Main' })
    await within(navigation).findByRole('tab', { name: 'Obsidian' })
    expect(within(navigation).queryByRole('tab', { name: 'Datasets' })).toBeNull()

    cleanup()
    window.hub.developer.get = async () => ({ metrics: true, experiments: true })
    render(<App />)
    const rail = within(screen.getByRole('navigation', { name: 'Main' }))
    const datasets = await rail.findByRole('tab', { name: 'Datasets' })
    const tabs = rail.getAllByRole('tab')
    expect(tabs[tabs.indexOf(datasets) - 1]).toBe(rail.getByRole('tab', { name: 'Metrics' }))
    expect(tabs[tabs.indexOf(datasets) + 1]).toBe(rail.getByRole('tab', { name: 'Experiments' }))
    expect(tabs[tabs.indexOf(datasets) + 2]).toBe(rail.getByRole('tab', { name: 'Workflow' }))
    fireEvent.click(datasets)

    expect(await screen.findByRole('heading', { level: 1, name: 'Datasets' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Datasets', selected: true })).toBeTruthy()
  })

  it('keeps Experiments out of the navigation while its switch is off, then puts it right after Datasets and opens it', async () => {
    experimentsHub([experimentOf([])])
    window.hub.library.list = async () => BOTH
    render(<App />)
    const navigation = screen.getByRole('navigation', { name: 'Main' })
    await within(navigation).findByRole('tab', { name: 'Obsidian' })
    expect(within(navigation).queryByRole('tab', { name: 'Experiments' })).toBeNull()

    cleanup()
    window.hub.developer.get = async () => ({ metrics: false, experiments: true })
    render(<App />)
    const rail = within(screen.getByRole('navigation', { name: 'Main' }))
    const experiments = await rail.findByRole('tab', { name: 'Experiments' })
    const tabs = rail.getAllByRole('tab')
    expect(tabs[tabs.indexOf(experiments) - 1]).toBe(rail.getByRole('tab', { name: 'Datasets' }))
    fireEvent.click(experiments)

    expect(await screen.findByRole('heading', { level: 1, name: 'Experiments' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Experiments', selected: true })).toBeTruthy()
    expect(await screen.findByRole('table', { name: 'Experiments' })).toBeTruthy()
  })

  it('follows the Metrics switch of the Settings screen at once, in both directions', async () => {
    render(<App />)

    fireEvent.click(await screen.findByRole('tab', { name: 'Settings' }))
    fireEvent.click(await screen.findByRole('switch', { name: 'Metrics' }))
    const metrics = await screen.findByRole('tab', { name: 'Metrics' })
    expect(metrics).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Metrics' }))

    await waitFor(() => expect(screen.queryByRole('tab', { name: 'Metrics' })).toBeNull())
  })

  it('leaves Progress without its link to Metrics while the Metrics switch is off', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('tab', { name: 'Progress' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Progress' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /is in Metrics/ })).toBeNull()
  })

  it('goes from Progress to Metrics and back by their links', async () => {
    // A record with analyses: an empty period shows no charts in Metrics, and no link with them.
    recordHub()
    window.hub.developer.get = async () => ({ metrics: true, experiments: false })
    render(<App />)

    fireEvent.click(screen.getByRole('tab', { name: 'Progress' }))
    fireEvent.click(await screen.findByRole('button', { name: /is in Metrics/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Metrics' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Metrics', selected: true })).toBeTruthy()

    fireEvent.click(await screen.findByRole('button', { name: /is in Progress/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Progress' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Progress', selected: true })).toBeTruthy()
  })

  it('shows the screen of a component only while it is installed or being installed', async () => {
    const shows = async (library: Library) => {
      cleanup()
      const list = vi.fn(async () => library)
      window.hub = fakeHub({ library: { list } })
      render(<App />)
      await waitFor(() => expect(list).toHaveBeenCalled())
      // Lets the listed library reach the navigation.
      await act(async () => undefined)
      return componentTabs()
    }

    expect(await shows(libraryOf())).toEqual([])
    expect(
      await shows(libraryOf(module('stylistic-word-addin', null), module('stylistic-obsidian', null)))
    ).toEqual([])
    expect(await shows(BOTH)).toEqual(['Word', 'Obsidian'])
    // Any Word module brings the Word screen: the one for an older Word too.
    expect(
      await shows(libraryOf(module('stylistic-word-addin-2016', '1.0.0', { worksWith: 'Word before 2024' })))
    ).toEqual(['Word'])
    expect(await shows(libraryOf(module('stylistic-obsidian', null, { requested: true })))).toEqual([
      'Obsidian'
    ])
  })

  it('keeps the open screen of a component after the component is uninstalled', async () => {
    let checked = () => undefined as void
    let library = BOTH
    window.hub = fakeHub({
      library: {
        list: async () => library,
        onChecked: (listener) => {
          checked = listener
          return () => undefined
        }
      }
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('tab', { name: 'Obsidian' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Stylistic for Obsidian' })).toBeTruthy()

    library = libraryOf()
    act(() => checked())

    await waitFor(() => expect(componentTabs()).toEqual(['Obsidian']))
    expect(screen.getByRole('tab', { name: 'Obsidian', selected: true })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Stylistic for Obsidian' })).toBeTruthy()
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
    ['Obsidian', 'Stylistic for Obsidian'],
    ['Server', 'Local server'],
    ['Provider', 'AI provider'],
    ['Library', 'Library'],
    ['Profiles', 'Profiles'],
    ['Workflow', 'Workflow'],
    ['Progress', 'Progress'],
    ['Metrics', 'Metrics'],
    ['Settings', 'Settings']
  ])('opens the %s screen from the navigation', async (tab, heading) => {
    window.hub.developer.get = async () => ({ metrics: true, experiments: false })
    render(<App />)

    fireEvent.click(await screen.findByRole('tab', { name: tab }))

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

    fireEvent.click(await screen.findByRole('tab', { name: tab }))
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

  // 40 s: this whole-app path measured 11-13 s of the 20 s hook budget (coverage suite run beside typecheck).
  it('starts an experiment from a recorded suggestion in Datasets and opens its page waiting for the agent', async () => {
    const { open } = experimentsHub([experimentOf([], { id: 'e-old', name: 'An older one' })])
    window.hub.developer.get = async () => ({ metrics: true, experiments: true })
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<App />)

    fireEvent.click(await screen.findByRole('tab', { name: 'Datasets' }))
    await screen.findByRole('table', { name: 'Recorded analyses' })
    const row = screen
      .getAllByRole('row')
      .find((entry) => within(entry).queryAllByText('Chapter notes').length > 0)!
    fireEvent.click(within(row).getByRole('button', { name: 'Open' }))
    const text = await screen.findByRole('region', { name: 'Text of part 1' })
    fireEvent.click(within(text).getByRole('button', { name: /At the moment when/ }))
    fireEvent.click(screen.getByRole('button', { name: 'See why it was suggested' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start experiment' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Start an experiment' }))
    fireEvent.change(dialog.getByRole('textbox', { name: 'Name' }), {
      target: { value: 'Dialogue dash' }
    })
    fireEvent.click(dialog.getByRole('button', { name: 'Start' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Dialogue dash' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Experiments', selected: true })).toBeTruthy()
    expect(open).toHaveBeenCalledWith('Dialogue dash', 's-2')
    const problem = within(screen.getByRole('region', { name: 'Step 1: The problem' }))
    // The suggestion's anchor shows twice: marked in its paragraph and as the Original fact beside it.
    expect(await problem.findAllByText('At the moment when')).toHaveLength(2)
    expect(problem.getByText('Original').nextElementSibling?.textContent).toBe('At the moment when')
    const tests = within(screen.getByRole('region', { name: 'Step 2: Tests' }))
    expect(tests.getByText('Waiting for your agent')).toBeTruthy()
    expect(tests.getByText('Work on the experiment "Dialogue dash" in Stylistic Hub.')).toBeTruthy()
    fireEvent.click(tests.getByRole('button', { name: 'Copy message for your agent' }))
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('Work on the experiment "Dialogue dash" in Stylistic Hub.')
    )
    fireEvent.click(problem.getByRole('button', { name: 'Why it was suggested' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Why it was suggested' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy reference for your agent' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Start experiment' })).toBeNull()
    expect(open).toHaveBeenCalledOnce()
  }, 40_000)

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
