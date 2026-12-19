// @vitest-environment happy-dom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ChartTooltip } from './ChartTooltip'

afterEach(cleanup)

/** The stack the chart hands its tooltip for one day. */
const BAR = {
  xAxisPoint: 'Dec 19',
  chartData: [
    { legend: 'Input', data: 812_000, color: '#257de0' },
    { legend: 'Cache read', data: 1_450_000, color: '#f47230' },
    { legend: 'Output', data: 61_000, color: '#00b894' }
  ]
}

describe('ChartTooltip', () => {
  it('names the day and every kind of the stack with its value as the screen writes it', () => {
    render(<ChartTooltip bar={BAR} measure="tokens" />)

    expect(screen.getByText('Dec 19')).toBeTruthy()
    const rows = screen.getAllByRole('listitem').map((row) => row.textContent)
    expect(rows).toEqual(['Input812K', 'Cache read1.4M', 'Output61K'])
  })

  it('writes the values of a cost chart as money', () => {
    const cost = {
      xAxisPoint: 'Dec 19',
      chartData: [{ legend: 'Output', data: 0.07, color: '#00b894' }]
    }
    render(<ChartTooltip bar={cost} measure="cost" />)

    expect(within(screen.getByRole('listitem')).getByText('$0.07')).toBeTruthy()
  })

  it('marks each row with the colour of its bar and hides the mark from assistive technology', () => {
    const { container } = render(<ChartTooltip bar={BAR} measure="tokens" />)
    const marks = [...container.querySelectorAll('[aria-hidden="true"]')] as HTMLElement[]

    expect(marks.map((mark) => mark.style.backgroundColor)).toEqual(['#257de0', '#f47230', '#00b894'])
  })
})
