// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'
import { ModelPicker } from './ModelPicker'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** A provider as the picker names it. */
const provider = (id: string, name: string): ProviderSummary => ({
  id,
  name,
  configured: true,
  authMethods: []
})
/** A model of a provider. */
const model = (providerId: string, id: string, name: string): ModelSummary => ({
  provider: providerId,
  id,
  name
})

/** The provider that names the first model's group. */
const PROVIDERS = [provider('anthropic', 'Anthropic')]
/** Two models of different providers; the first id holds a slash. */
const MODELS = [model('anthropic', 'claude/one', 'Claude One'), model('local', 'm1', 'Local One')]

describe('ModelPicker', () => {
  it('asks to sign in when there are no models', () => {
    render(<ModelPicker models={[]} model={undefined} providers={[]} onChoose={vi.fn()} />)
    expect(screen.getByText('Sign in to a provider to choose a model.')).toBeTruthy()
  })

  it('offers a placeholder while no model is chosen, grouped by provider name or id', () => {
    render(<ModelPicker models={MODELS} model={undefined} providers={PROVIDERS} onChoose={vi.fn()} />)
    const box = screen.getByRole('combobox', { name: 'Model for every AI step' }) as HTMLInputElement
    expect(box.value).toBe('')
    expect(box.placeholder).toBe('Choose a model')
    fireEvent.click(box)
    expect(screen.getByRole('group', { name: 'Anthropic' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'local' })).toBeTruthy()
  })

  it('shows the chosen model and reports another choice', () => {
    const onChoose = vi.fn()
    render(<ModelPicker models={MODELS} model={MODELS[0]} providers={PROVIDERS} onChoose={onChoose} />)
    const box = screen.getByRole('combobox', { name: 'Model for every AI step' }) as HTMLInputElement
    expect(box.value).toBe('Claude One')
    fireEvent.click(box)
    fireEvent.click(screen.getByRole('option', { name: 'Local One' }))
    expect(onChoose).toHaveBeenCalledWith('local', 'm1')
  })

  it('keeps slashes of the model id', () => {
    const onChoose = vi.fn()
    render(<ModelPicker models={MODELS} model={MODELS[1]} providers={PROVIDERS} onChoose={onChoose} />)
    fireEvent.click(screen.getByRole('combobox'))
    fireEvent.click(screen.getByRole('option', { name: 'Claude One' }))
    expect(onChoose).toHaveBeenCalledWith('anthropic', 'claude/one')
  })
})
