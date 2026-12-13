// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { ModelSummary, ProviderSummary } from '../../../shared/bridge'
import { ModelCombobox } from './ModelCombobox'
import type { ModelComboboxProps } from './model-combobox.types'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** A model of a provider. */
const model = (provider: string, id: string, name: string): ModelSummary => ({ provider, id, name })

/** Providers that name the groups; `local` is unlisted and falls back to its id. */
const PROVIDERS: ProviderSummary[] = [
  { id: 'anthropic', name: 'Anthropic', configured: true, authMethods: [] },
  { id: 'openai', name: 'OpenAI', configured: true, authMethods: [] }
]
/** Models of three providers; the first id holds a slash. */
const MODELS = [
  model('anthropic', 'claude/one', 'Claude One'),
  model('openai', 'gpt-5', 'GPT-5'),
  model('openai', 'o4', 'O4 Mini'),
  model('local', 'm1', 'Local One')
]

/** Renders the combobox with the defaults and the given overrides. */
function setup(props: Partial<ModelComboboxProps> = {}) {
  const onChoose = vi.fn()
  render(<ModelCombobox label="Model" models={MODELS} providers={PROVIDERS} onChoose={onChoose} {...props} />)
  return { onChoose, box: screen.getByRole('combobox', { name: 'Model' }) as HTMLInputElement }
}

describe('ModelCombobox', () => {
  it('is named by its label and shows the chosen model', () => {
    const { box } = setup({ model: { provider: 'openai', id: 'gpt-5' } })
    expect(box.value).toBe('GPT-5')
  })

  it('lets the whole name be erased and another typed in its place, choosing nothing until an option is picked', () => {
    const { box, onChoose } = setup({ model: { provider: 'openai', id: 'gpt-5' } })
    fireEvent.click(box)

    fireEvent.change(box, { target: { value: '' } })
    expect(box.value).toBe('')
    fireEvent.change(box, { target: { value: 'Claude' } })

    expect(box.value).toBe('Claude')
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Claude One'])
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('shows the placeholder while no model is chosen', () => {
    const { box } = setup({ placeholder: 'Mixed · 3 models' })
    expect(box.value).toBe('')
    expect(box.placeholder).toBe('Mixed · 3 models')
  })

  it('groups the options by provider name, or by id when it is unlisted', () => {
    const { box } = setup()
    fireEvent.click(box)
    expect(screen.getByRole('group', { name: 'Anthropic' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'OpenAI' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'local' })).toBeTruthy()
  })

  it('filters by model name, case-insensitively', () => {
    const { box } = setup()
    fireEvent.click(box)
    fireEvent.change(box, { target: { value: 'gpt' } })
    expect(screen.getByRole('option', { name: 'GPT-5' })).toBeTruthy()
    expect(screen.queryByRole('option', { name: 'Claude One' })).toBeNull()
  })

  it('filters by provider name', () => {
    const { box } = setup()
    fireEvent.click(box)
    fireEvent.change(box, { target: { value: 'OPENAI' } })
    expect(screen.getByRole('option', { name: 'GPT-5' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'O4 Mini' })).toBeTruthy()
    expect(screen.queryByRole('option', { name: 'Local One' })).toBeNull()
  })

  it('says no models match when nothing does', () => {
    const { box } = setup()
    fireEvent.click(box)
    fireEvent.change(box, { target: { value: 'zzz' } })
    expect(screen.getByText('No models match')).toBeTruthy()
  })

  it('reports a chosen model once, keeping the slashes of its id', () => {
    const { onChoose, box } = setup()
    fireEvent.click(box)
    fireEvent.click(screen.getByRole('option', { name: 'Claude One' }))
    expect(onChoose).toHaveBeenCalledTimes(1)
    expect(onChoose).toHaveBeenCalledWith('anthropic', 'claude/one')
  })

  it('keeps an id that holds the suggestions prefix, outside the suggestions', () => {
    const odd = model('openai', 'tuned-suggested:v2', 'Tuned V2')
    const { onChoose, box } = setup({ models: [...MODELS, odd] })
    fireEvent.click(box)
    fireEvent.click(screen.getByRole('option', { name: 'Tuned V2' }))
    expect(onChoose).toHaveBeenCalledWith('openai', 'tuned-suggested:v2')
  })

  it('keeps the choice when the text is cleared and the list is left', () => {
    const { onChoose, box } = setup({ model: { provider: 'openai', id: 'gpt-5' } })
    fireEvent.click(box)
    fireEvent.change(box, { target: { value: '' } })
    fireEvent.keyDown(box, { key: 'Escape' })
    expect(onChoose).not.toHaveBeenCalled()
    expect(box.value).toBe('GPT-5')
  })

  it('lists the suggested models first, in their own group', () => {
    const { box } = setup({ suggested: [{ provider: 'openai', id: 'o4' }] })
    fireEvent.click(box)
    const group = screen.getByRole('group', { name: 'Suggested for this step' })
    expect(group.textContent).toContain('O4 Mini')
    expect(screen.getAllByRole('group')[0]).toBe(group)
  })

  it('reports a model chosen among the suggestions', () => {
    const { onChoose, box } = setup({ suggested: [{ provider: 'openai', id: 'o4' }] })
    fireEvent.click(box)
    const group = screen.getByRole('group', { name: 'Suggested for this step' })
    fireEvent.click(group.querySelector('[role="option"]') as Element)
    expect(onChoose).toHaveBeenCalledWith('openai', 'o4')
  })

  it('shows the hint and can be disabled', () => {
    const { box } = setup({ hint: 'Used for corrections', disabled: true })
    expect(screen.getByText('Used for corrections')).toBeTruthy()
    expect(box.disabled).toBe(true)
  })
})
