// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { doneTest, spanTestOf, testOf } from '../ExperimentsScreen/experiments-screen.fixtures'
import { TestCard } from './TestCard'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

describe('TestCard', () => {
  it('shows Parts for a test of parts and Replays for a test of one recorded step', () => {
    const { unmount } = render(
      <TestCard test={testOf('t-part')} number={1} asked={false} onStart={vi.fn()} />
    )
    const partCard = within(screen.getByRole('region', { name: 'Test 1' }))
    expect(partCard.getByText('Parts')).toBeTruthy()
    expect(partCard.getByText('part 1 of chunk c-1')).toBeTruthy()
    expect(partCard.queryByText('Replays')).toBeNull()
    unmount()

    render(<TestCard test={spanTestOf('t-span')} number={2} asked={false} onStart={vi.fn()} />)
    const spanCard = within(screen.getByRole('region', { name: 'Test 2' }))
    expect(spanCard.getByText('Replays')).toBeTruthy()
    expect(spanCard.getByText('recorded step feedback')).toBeTruthy()
    expect(spanCard.queryByText('Parts')).toBeNull()
    expect(spanCard.getByRole('button', { name: 'Start test' })).toBeTruthy()
  })

  it('starts a planned test through the button the card body draws, and stays pressed once asked', () => {
    const onStart = vi.fn()
    const { unmount } = render(
      <TestCard test={testOf('t-part')} number={1} asked={false} onStart={onStart} />
    )
    const card = within(screen.getByRole('region', { name: 'Test 1' }))

    fireEvent.click(card.getByRole('button', { name: 'Start test' }))

    expect(onStart).toHaveBeenCalledOnce()
    unmount()

    render(<TestCard test={testOf('t-part')} number={1} asked onStart={onStart} />)
    const asked = within(screen.getByRole('region', { name: 'Test 1' }))
    const button = asked.getByRole('button', { name: 'Starting…' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('shows what a started test came to and no Start button', () => {
    render(<TestCard test={doneTest('t-done')} number={3} asked={false} onStart={vi.fn()} />)
    const card = within(screen.getByRole('region', { name: 'Test 3' }))

    expect(card.getByText('Done')).toBeTruthy()
    expect(card.getByText('Spent $0.05 · 400 tokens · 2 requests')).toBeTruthy()
    expect(card.queryByRole('button', { name: 'Start test' })).toBeNull()
  })
})
