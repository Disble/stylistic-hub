// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { HubBridge, PipelineStep, PipelineView } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { ProviderScreen } from './ProviderScreen'

/** The fake bridge's provider API, with Anthropic signed in and two of its models. */
let api: HubBridge['provider']

beforeEach(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
  const base = fakeHub().provider
  api = {
    ...base,
    list: vi.fn(async () => [
      {
        id: 'anthropic',
        name: 'Anthropic',
        configured: true,
        authMethods: [{ type: 'oauth' as const, label: 'Claude' }]
      }
    ]),
    listModels: vi.fn(async () => [
      { provider: 'anthropic', id: 'claude-a', name: 'Claude A' },
      { provider: 'anthropic', id: 'claude-b', name: 'Claude B' }
    ]),
    getModel: vi.fn(async () => ({ provider: 'anthropic', id: 'claude-a', name: 'Claude A' })),
    setModel: vi.fn(async (provider: string, id: string) => ({ provider, id, name: id })),
    getFastMode: vi.fn(async () => ({ enabled: false, supported: true, model: 'anthropic/claude-a' }))
  }
  window.hub = { ...fakeHub(), provider: api }
})

afterEach(cleanup)

/** The privacy notice, as it reads now that every AI step may use its own provider. */
const PRIVACY =
  'The text you analyze and the document’s style profile go only to the providers your AI steps use; the hub sends nothing else anywhere (no telemetry).'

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
  await screen.findByText('Anthropic')
}

/** An AI step of the pipeline that runs the given model. */
function aiStep(id: string, order: number, title: string, effective: string, fallback = false): PipelineStep {
  return {
    id,
    group: 'analysis',
    order,
    fixed: false,
    usesModel: true,
    title,
    summary: '',
    description: '',
    available: true,
    model: { chosen: null, effective, fallback },
    options: []
  }
}

/** A pipeline whose AI steps run the given models, one step each, plus a step with no model. */
function pipelineOf(...effective: string[]): PipelineView {
  const titles = ['Your instructions', 'Style review', 'Learn from your replies']
  return {
    schemaVersion: 1,
    steps: [
      { ...aiStep('quick', 5, 'Quick checks', 'x/y'), usesModel: false },
      ...effective.map((model, i) => aiStep(`s${i}`, 10 + i, titles[i] ?? `Step ${i}`, model))
    ],
    fastMode: false
  }
}

/** Gives the screen a server that has this pipeline; returns the spy that sets one model everywhere. */
function withPipeline(view: PipelineView | undefined) {
  const useModelEverywhere = vi.fn(async () => view)
  window.hub = {
    ...window.hub,
    ...fakeHub({ pipeline: { get: async () => view, useModelEverywhere } }),
    provider: api
  }
  return useModelEverywhere
}

/** Three AI steps on two different models. */
const MIXED = () => pipelineOf('anthropic/claude-a', 'anthropic/claude-b', 'anthropic/claude-b')
/** Two AI steps on the same model. */
const UNIFORM = () => pipelineOf('anthropic/claude-b', 'anthropic/claude-b')

describe('ProviderScreen with a pipeline', () => {
  it('shows the model every AI step runs and sets it everywhere when another is chosen', async () => {
    const everywhere = withPipeline(UNIFORM())
    await renderScreen()
    await waitFor(() => expect(modelBox().value).toBe('Claude B'))
    expect(
      screen.getByText(
        'Each AI step can use its own model, set in Workflow. Picking one here sets it for all of them.'
      )
    ).toBeTruthy()

    chooseModel('Claude A')

    await waitFor(() => expect(everywhere).toHaveBeenCalledWith('anthropic', 'claude-a'))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(api.setModel).not.toHaveBeenCalled()
  })

  it('shows no model and says how many are mixed', async () => {
    withPipeline(MIXED())
    await renderScreen()

    await waitFor(() => expect(modelBox().placeholder).toBe('Mixed · 2 models'))
    expect(modelBox().value).toBe('')
    expect(
      screen.getByText(
        'Your AI steps use different models, listed at the bottom of this page. Picking one here sets it for all of them.'
      )
    ).toBeTruthy()
  })

  it('asks before replacing mixed models, naming the steps', async () => {
    const everywhere = withPipeline(MIXED())
    await renderScreen()
    await waitFor(() => expect(modelBox().placeholder).toBe('Mixed · 2 models'))

    chooseModel('Claude A')

    const dialog = await screen.findByRole('dialog', { name: 'Use Claude A for every AI step?' })
    expect(dialog.textContent).toContain(
      'Your instructions, Style review and Learn from your replies will all use Claude A. The models you picked for single steps are replaced.'
    )
    expect(everywhere).not.toHaveBeenCalled()
  })

  it('keeps the different models when the confirmation is declined', async () => {
    const everywhere = withPipeline(MIXED())
    await renderScreen()
    await waitFor(() => expect(modelBox().placeholder).toBe('Mixed · 2 models'))
    chooseModel('Claude A')

    fireEvent.click(await screen.findByRole('button', { name: 'Keep different models' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(everywhere).not.toHaveBeenCalled()
    expect(api.setModel).not.toHaveBeenCalled()
  })

  it('keeps the different models when the confirmation is closed with Escape', async () => {
    const everywhere = withPipeline(MIXED())
    await renderScreen()
    await waitFor(() => expect(modelBox().placeholder).toBe('Mixed · 2 models'))
    chooseModel('Claude A')

    const dialog = await screen.findByRole('dialog', {
      name: 'Use Claude A for every AI step?',
      hidden: true
    })
    fireEvent.keyDown(dialog, { key: 'Escape' })

    await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull())
    expect(everywhere).not.toHaveBeenCalled()
    expect(api.setModel).not.toHaveBeenCalled()
  })

  it('sets the model everywhere once the confirmation is accepted', async () => {
    const everywhere = withPipeline(MIXED())
    await renderScreen()
    await waitFor(() => expect(modelBox().placeholder).toBe('Mixed · 2 models'))
    chooseModel('Claude A')

    fireEvent.click(await screen.findByRole('button', { name: 'Use Claude A everywhere' }))

    await waitFor(() => expect(everywhere).toHaveBeenCalledWith('anthropic', 'claude-a'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('counts a step that fell back with the model it runs now', async () => {
    const view = pipelineOf('anthropic/claude-b', 'anthropic/claude-b')
    withPipeline({
      ...view,
      steps: view.steps.map((s) =>
        s.usesModel ? aiStep(s.id, s.order, s.title, 'anthropic/claude-b', true) : s
      )
    })
    await renderScreen()

    await waitFor(() => expect(modelBox().value).toBe('Claude B'))
  })

  it('lists connections first, then privacy, fast mode and the breakdown last', async () => {
    withPipeline(MIXED())
    await renderScreen()
    const breakdown = await screen.findByRole('heading', { name: 'Your AI steps use different models' })
    const options = screen.getByRole('region', { name: 'Connection options' })
    const privacy = screen.getByText(PRIVACY)
    const fast = await screen.findByRole('switch', { name: 'Fast mode' })
    const follows = (a: Element, b: Element) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING

    expect(follows(options, privacy)).toBeTruthy()
    expect(follows(privacy, fast)).toBeTruthy()
    expect(follows(fast, breakdown)).toBeTruthy()
  })

  it('lists each AI step with its model and provider, and none for a uniform pipeline', async () => {
    withPipeline(MIXED())
    await renderScreen()

    const row = (await screen.findByRole('row', { name: /Style review/ })) as HTMLElement
    expect(within(row).getByText('Claude B')).toBeTruthy()
    expect(within(row).getByText('Anthropic')).toBeTruthy()
    expect(screen.getAllByRole('row')).toHaveLength(4)
  })

  it('shows a model the list lacks by its id', async () => {
    withPipeline(pipelineOf('anthropic/claude-a', 'zzz/mystery'))
    await renderScreen()

    const row = await screen.findByRole('row', { name: /Style review/ })
    expect(within(row).getByText('mystery')).toBeTruthy()
    expect(within(row).getByText('zzz')).toBeTruthy()
  })

  it('says a local model runs on this computer instead of naming a provider id', async () => {
    withPipeline(pipelineOf('anthropic/claude-a', 'local/qwen3:8b'))
    await renderScreen()

    const row = await screen.findByRole('row', { name: /Style review/ })
    expect(within(row).getByText('This computer')).toBeTruthy()
    expect(within(row).queryByText('local')).toBeNull()
  })

  it('says a step has no model when there is no global model to fall back to', async () => {
    const view = pipelineOf('anthropic/claude-a', 'anthropic/claude-b', 'anthropic/claude-a')
    const last = view.steps[3]!
    view.steps[3] = { ...last, model: { chosen: null, effective: null, fallback: false } }
    withPipeline(view)
    await renderScreen()

    const row = await screen.findByRole('row', { name: /Learn from your replies/ })
    expect(within(row).getByText('No model')).toBeTruthy()
  })

  it('shows no breakdown when every step runs the same model', async () => {
    withPipeline(UNIFORM())
    await renderScreen()
    await waitFor(() => expect(modelBox().value).toBe('Claude B'))

    expect(screen.queryByRole('heading', { name: 'Your AI steps use different models' })).toBeNull()
  })

  it('offers to change one step in Workflow only when the screen can open it', async () => {
    withPipeline(MIXED())
    const open = vi.fn()
    const { unmount } = render(<ProviderScreen onOpenWorkflow={open} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change one step in Workflow' }))
    expect(open).toHaveBeenCalledTimes(1)
    unmount()

    render(<ProviderScreen />)
    await screen.findByRole('heading', { name: 'Your AI steps use different models' })
    expect(screen.queryByRole('button', { name: 'Change one step in Workflow' })).toBeNull()
  })

  it('keeps saving through the global model on a server without the pipeline', async () => {
    withPipeline(undefined)
    await renderScreen()
    await waitFor(() => expect(modelBox().value).toBe('Claude A'))

    chooseModel('Claude B')

    await waitFor(() => expect(api.setModel).toHaveBeenCalledWith('anthropic', 'claude-b'))
    expect(screen.queryByText(/set in Workflow/)).toBeNull()
  })
})
