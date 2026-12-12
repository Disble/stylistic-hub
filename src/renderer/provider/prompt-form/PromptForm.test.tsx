// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LoginPrompt } from '../../../shared/login/login'
import { PromptForm } from './PromptForm'

afterEach(cleanup)

/** Shows the form for a prompt and returns the answer spy. */
function show(prompt: LoginPrompt) {
  const onAnswer = vi.fn()
  render(<PromptForm promptId="p1" prompt={prompt} onAnswer={onAnswer} />)
  return onAnswer
}

describe('PromptForm', () => {
  it('answers a text prompt with what was typed, with its placeholder', () => {
    const onAnswer = show({ type: 'text', message: 'Name?', placeholder: 'your name' })
    const input = screen.getByPlaceholderText('your name')
    expect(input.getAttribute('type')).toBe('text')
    fireEvent.change(input, { target: { value: 'Ana' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onAnswer).toHaveBeenCalledWith('p1', 'Ana')
  })

  it('hides a secret and shows no placeholder when there is none', () => {
    show({ type: 'secret', message: 'Key?' })
    const input = screen.getByLabelText('Key?')
    expect(input.getAttribute('type')).toBe('password')
    expect(input.getAttribute('placeholder')).toBeNull()
  })

  it('answers a select prompt with the chosen option id', () => {
    const onAnswer = show({
      type: 'select',
      message: 'Which?',
      options: [
        { id: 'a', label: 'Alpha' },
        { id: 'b', label: 'Beta' }
      ]
    })
    fireEvent.click(screen.getByRole('radio', { name: 'Beta' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onAnswer).toHaveBeenCalledWith('p1', 'b')
  })
})
