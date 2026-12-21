// @vitest-environment happy-dom
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { formatLocalDay } from '../../metrics/format'
import { experimentOf, experimentsHub, spanDoneTest } from '../ExperimentsScreen/experiments-screen.fixtures'
import type { ExperimentNav } from '../experiment-nav'
import { SpanResult } from './SpanResult'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})

describe('SpanResult', () => {
  it('leads back to the experiments list and the experiment page from its breadcrumbs', () => {
    const nav: ExperimentNav = {
      list: vi.fn(),
      page: vi.fn(),
      report: vi.fn(),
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
})
