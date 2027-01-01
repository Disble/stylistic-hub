// @vitest-environment happy-dom
import type { VerticalStackedChartProps } from '@fluentui/react-charts'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { AcceptedPerWeek } from './AcceptedPerWeek'

// Fluent may request a callout before a stack is selected.
vi.mock('@fluentui/react-charts', () => ({
  VerticalStackedBarChart: ({
    data,
    onRenderCalloutPerStack
  }: {
    data: VerticalStackedChartProps[]
    onRenderCalloutPerStack: (bar?: VerticalStackedChartProps) => ReactNode
  }) => (
    <>
      <div data-testid="unselected">{onRenderCalloutPerStack()}</div>
      <div data-testid="selected">{onRenderCalloutPerStack(data[0])}</div>
    </>
  )
}))

afterEach(cleanup)

it('shows weekly counts only when the chart supplies a stack', () => {
  render(
    <AcceptedPerWeek
      weeks={[{ week: '2026-12-07', accepted: 6, rejected: 2, notReviewed: 3 }]}
      headline={{ acceptedShare: 0.75, suggestionsPerThousandWords: null }}
      previous={null}
      against={undefined}
    />
  )

  expect(screen.getByTestId('unselected').childNodes).toHaveLength(0)
  const selected = within(screen.getByTestId('selected'))
  expect(selected.getByText('Week of Dec 7')).toBeTruthy()
  expect(selected.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
    'Accepted6',
    'Rejected2',
    'Not reviewed yet3'
  ])
})
