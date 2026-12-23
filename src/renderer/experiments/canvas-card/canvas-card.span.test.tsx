// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { ExperimentTest } from '../../../shared/bridge'
import { cardOf, spanDoneTest, spanTestOf } from '../ExperimentsScreen/experiments-screen.fixtures'
import { CanvasCardView } from './CanvasCardView'
import type { CardContext } from './canvas-card.types'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(() => {
  cleanup()
})

/** What a card needs besides itself: the tests it may draw and the ways to act on them. */
function contextOf(tests: ExperimentTest[]): CardContext {
  return {
    tests,
    starting: { start: vi.fn(), asked: new Set(), error: undefined },
    onChoose: vi.fn(),
    onComment: vi.fn()
  }
}

/** The name and value of every fact the card lists. */
function factsOf(element: HTMLElement) {
  return Object.fromEntries(
    within(element)
      .queryAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent])
  )
}

describe('a canvas card of a span test', () => {
  it('shows the recorded step on a result card with no suggestion verdict or counts', () => {
    const test = spanDoneTest('t-span')
    render(
      <CanvasCardView
        card={cardOf('c-result', { kind: 'result', data: { testId: test.id } })}
        context={contextOf([test])}
        selected={false}
        onSelect={() => undefined}
      />
    )
    const card = within(screen.getByRole('region', { name: 'Result' }))

    expect(card.queryByText(/No clear damage shows in any part/)).toBeNull()
    expect(card.queryByText(/0 of 0/)).toBeNull()
    expect(card.queryByText(/Accepted lost/)).toBeNull()
    expect(card.getByText('recorded step feedback')).toBeTruthy()
    expect(card.getByText('No automatic verdict: the two answers are yours to compare.')).toBeTruthy()
  })

  it('shows the recorded step instead of empty parts on a replay plan card and keeps its estimate and Start', () => {
    const test = spanTestOf('t-plan')
    render(
      <CanvasCardView
        card={cardOf('c-plan', { kind: 'replay_plan', data: { testId: test.id } })}
        context={contextOf([test])}
        selected={false}
        onSelect={() => undefined}
      />
    )
    const region = screen.getByRole('region', { name: 'Replay plan' })
    const card = within(region)

    expect(card.queryByText('Parts')).toBeNull()
    expect(factsOf(region)).toMatchObject({
      Replays: 'recorded step feedback',
      Estimate: expect.stringContaining('$0.02')
    })
    expect(card.getByRole('button', { name: 'Start test' })).toBeTruthy()
  })

  it('keeps what a finished span test spent on its progress card', () => {
    const test = spanDoneTest('t-span')
    render(
      <CanvasCardView
        card={cardOf('c-progress', { kind: 'progress', data: { testId: test.id } })}
        context={contextOf([test])}
        selected={false}
        onSelect={() => undefined}
      />
    )
    const card = within(screen.getByRole('region', { name: 'Progress' }))

    expect(card.getByText(/^Spent \$0\.02/)).toBeTruthy()
  })
})
