// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { PipelineStep } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { aiStep, card, pipeline, show, step } from './workflow-screen.fixtures'
import { WorkflowScreen } from './WorkflowScreen'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

describe('names it cannot find', () => {
  it('shows the id of a model Pi no longer lists and the id of an unknown provider', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, {
          model: { chosen: null, effective: 'mystery/ghost-1', fallback: false }
        })
      )
    )
    const review = await screen.findByRole('button', { name: /Title of review/ })
    expect(within(review).getByText('ghost-1')).toBeTruthy()

    fireEvent.click(review)

    const panel = screen.getByRole('complementary', { name: 'Step details' })
    expect(within(panel).getByText('Your mystery subscription')).toBeTruthy()
    expect(within(panel).getByText('Your text is sent to mystery.')).toBeTruthy()
  })

  it('treats an option kind from a newer server as one it cannot change', async () => {
    const future = {
      id: 'novel',
      kind: 'dial',
      label: 'Dial of the future'
    } as unknown as PipelineStep['options'][number]
    show(pipeline(step('review', 'analysis', 40, { options: [future] })))
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    const panel = screen.getByRole('complementary', { name: 'Step details' })
    expect(within(panel).getByText('Dial of the future')).toBeTruthy()
    expect(within(panel).getByText('Update the hub to change this.')).toBeTruthy()
  })

  it('shows the screen with no models when Pi cannot list them', async () => {
    window.hub = fakeHub({
      pipeline: { get: async () => pipeline() },
      provider: {
        list: async () => {
          throw new Error('Pi is not ready.')
        }
      }
    })
    render(<WorkflowScreen onOpenProvider={vi.fn()} />)

    const review = await screen.findByRole('button', { name: /Title of review/ })
    expect(within(review).getByText('gpt-5')).toBeTruthy()
    fireEvent.click(review)
    expect(
      within(screen.getByRole('complementary')).getByText('Sign in to a provider to choose a model.')
    ).toBeTruthy()
  })
})

describe('fast mode', () => {
  it('offers the switch on a step that uses a model, and not on a fixed one', async () => {
    show(pipeline())
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))
    expect(await screen.findByRole('switch', { name: 'Fast mode' })).toBeTruthy()
    expect(screen.getByText('Applies to every step whose model supports it.')).toBeTruthy()

    fireEvent.click(card('input'))
    expect(screen.queryByRole('switch', { name: 'Fast mode' })).toBeNull()
  })

  it('turns fast mode on and off from the panel', async () => {
    const setFastMode = vi.fn(async (enabled: boolean) => ({
      enabled,
      supported: true,
      model: 'openai/gpt-5'
    }))
    show(pipeline(), {}, vi.fn(), { setFastMode })
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('review'))
    const fast = (await screen.findByRole('switch', { name: 'Fast mode' })) as HTMLInputElement

    fireEvent.click(fast)
    await waitFor(() => expect(setFastMode).toHaveBeenLastCalledWith(true))
    await waitFor(() => expect(fast.checked).toBe(true))
    fireEvent.click(fast)

    await waitFor(() => expect(setFastMode).toHaveBeenLastCalledWith(false))
  })

  it('shows why fast mode could not be saved', async () => {
    const setFastMode = vi.fn(async () => {
      throw new Error('The provider refused fast mode.')
    })
    show(pipeline(), {}, vi.fn(), { setFastMode })
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('review'))

    fireEvent.click(await screen.findByRole('switch', { name: 'Fast mode' }))

    expect(await screen.findByText('The provider refused fast mode.')).toBeTruthy()
  })
})

describe('header summary', () => {
  it('says every AI step uses one model and goes to AI provider to change it for all', async () => {
    const onOpenProvider = show(pipeline())

    expect(await screen.findByText('Every AI step uses GPT-5')).toBeTruthy()
    expect(
      screen.getByText('Change it for all steps on AI provider, or for a single step in its panel.')
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change for all steps' }))

    expect(onOpenProvider).toHaveBeenCalledTimes(1)
  })

  it('says how many models the AI steps use and offers to go back to one', async () => {
    const onOpenProvider = show(
      pipeline(
        aiStep('feedback', 'learning', 60, {
          model: { chosen: 'local/llama', effective: 'local/llama', fallback: false }
        })
      )
    )

    expect(await screen.findByText('Your AI steps use 2 models')).toBeTruthy()
    expect(
      screen.getByText(
        'Each card shows its model. To go back to one model for everything, pick it on AI provider.'
      )
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Use one model for all steps' }))

    expect(onOpenProvider).toHaveBeenCalledTimes(1)
  })

  it('asks to sign in when there is no model at all', async () => {
    const none = { chosen: null, effective: null, fallback: false }
    const onOpenProvider = show(
      pipeline(
        aiStep('review', 'analysis', 40, { model: none }),
        aiStep('prefs', 'analysis', 30, { model: none }),
        aiStep('feedback', 'learning', 60, { model: none }),
        aiStep('chat', 'on-request', 80, { model: none })
      )
    )

    expect(await screen.findByText('No AI model yet')).toBeTruthy()
    expect(
      screen.getByText('Sign in on AI provider and pick a model. Every AI step will use it.')
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go to AI provider' }))

    expect(onOpenProvider).toHaveBeenCalledTimes(1)
  })
})

describe('states', () => {
  it('shows a calm waiting state while the pipeline loads', () => {
    window.hub = fakeHub({ pipeline: { get: () => new Promise(() => undefined) } })

    render(<WorkflowScreen onOpenProvider={vi.fn()} />)

    expect(screen.getByRole('status').textContent).toBe('Starting the hub server…')
  })

  it('shows why the pipeline could not load', async () => {
    window.hub = fakeHub({
      pipeline: {
        get: async () => {
          throw new Error('The server said no.')
        }
      }
    })

    render(<WorkflowScreen onOpenProvider={vi.fn()} />)

    expect(await screen.findByText('The server said no.')).toBeTruthy()
  })

  it('shows why a change was not saved, keeping the pipeline', async () => {
    const setOption = vi.fn(async () => {
      throw new Error('That value is not valid.')
    })
    show(pipeline(), { setOption })
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('prefs'))
    const field = screen.getByRole('textbox', { name: 'Instructions, one per line' })

    fireEvent.change(field, { target: { value: 'x' } })
    fireEvent.blur(field)

    expect(await screen.findByText('That value is not valid.')).toBeTruthy()
    expect(card('prefs')).toBeTruthy()
  })

  it('lists today’s steps read-only when the server is older than the pipeline', async () => {
    show(undefined)

    expect(await screen.findByText('Update the local server to adjust these steps.')).toBeTruthy()
    const list = screen.getByRole('list', { name: 'Workflow steps, in order' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(7)
    expect(within(list).getByText('Style review')).toBeTruthy()
    expect(within(list).getByText('Edit profiles with Pi')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})
