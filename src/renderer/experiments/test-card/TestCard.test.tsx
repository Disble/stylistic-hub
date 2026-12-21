// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { spanTestOf, testOf } from '../ExperimentsScreen/experiments-screen.fixtures'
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
})
