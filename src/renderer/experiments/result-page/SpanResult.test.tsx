// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { formatLocalDay } from '../../metrics/format'
import { experimentOf, experimentsHub, spanDoneTest } from '../ExperimentsScreen/experiments-screen.fixtures'
import type { ExperimentNav } from '../experiment-nav'
import { SpanResult } from './SpanResult'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

describe('SpanResult', () => {
  it('leads back to the experiments list and the experiment page from its breadcrumbs', () => {
    const nav: ExperimentNav = {
      list: vi.fn(),
      page: vi.fn(),
      tests: vi.fn(),
      result: vi.fn()
    }
    const experiment = experimentOf([spanDoneTest('t-1')], { state: 'closed' })
    const test = experiment.tests[0]!
    experimentsHub([experiment], [])
    render(<SpanResult experiment={experiment} test={test} nav={nav} />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: `Test of ${formatLocalDay(test.finishedAt ?? test.createdAt)}, recorded step feedback`
      })
    ).toBeTruthy()
    const crumbs = within(screen.getByRole('navigation', { name: /breadcrumb/i }))
    fireEvent.click(crumbs.getByRole('button', { name: experiment.name }))
    expect(nav.page).toHaveBeenCalledWith(experiment.id)
    fireEvent.click(crumbs.getByRole('button', { name: 'Experiments' }))
    expect(nav.list).toHaveBeenCalledOnce()
  })

  it('shows the recorded and replayed answers with the model, tier and prompt version of each', () => {
    const nav: ExperimentNav = {
      list: vi.fn(),
      page: vi.fn(),
      tests: vi.fn(),
      result: vi.fn()
    }
    const experiment = experimentOf([spanDoneTest('t-1')], { state: 'closed' })
    const test = experiment.tests[0]!
    const span = test.result!.span!
    experimentsHub([experiment], [])
    render(<SpanResult experiment={experiment} test={test} nav={nav} />)

    const recorded = screen.getByRole('heading', { level: 2, name: 'Recorded' }).closest('section')!
    expect(within(recorded).getByText('claude-sonnet-5-5')).toBeTruthy()
    expect(within(recorded).getByText('not used')).toBeTruthy()
    expect(within(recorded).getByText('a1b2c3d')).toBeTruthy()
    expect(recorded.querySelector('pre')?.textContent).toBe(JSON.stringify(span.before, null, 2))

    const replay = screen.getByRole('heading', { level: 2, name: 'Replay' }).closest('section')!
    expect(within(replay).getByText('gpt-5-mini')).toBeTruthy()
    expect(within(replay).getByText('used')).toBeTruthy()
    expect(within(replay).getByText('e5f6a7b')).toBeTruthy()
    expect(replay.querySelector('pre')?.textContent).toBe(JSON.stringify(span.after, null, 2))
  })
})
