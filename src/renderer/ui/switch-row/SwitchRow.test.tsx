// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SwitchRow } from './SwitchRow'

afterEach(cleanup)

describe('SwitchRow', () => {
  it('names its switch by the title, describes it by the line under it and says Off or On beside it', () => {
    const { rerender } = render(
      <SwitchRow title="Metrics" description="Usage and cost." checked={false} onChange={vi.fn()} />
    )

    const off = screen.getByRole('switch', { name: 'Metrics' })
    expect((off as HTMLInputElement).checked).toBe(false)
    expect(screen.getByText('Off')).toBeTruthy()
    expect(off.getAttribute('aria-describedby')).toBeTruthy()

    rerender(<SwitchRow title="Metrics" description="Usage and cost." checked onChange={vi.fn()} />)

    expect((screen.getByRole('switch', { name: 'Metrics' }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText('On')).toBeTruthy()
  })

  it('reports the new state when clicked, and does nothing while disabled', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <SwitchRow title="Metrics" description="Usage and cost." checked={false} onChange={onChange} />
    )

    fireEvent.click(screen.getByRole('switch', { name: 'Metrics' }))
    expect(onChange).toHaveBeenCalledWith(true)

    onChange.mockClear()
    rerender(
      <SwitchRow title="Metrics" description="Usage and cost." checked={false} disabled onChange={onChange} />
    )
    fireEvent.click(screen.getByRole('switch', { name: 'Metrics' }))
    expect(onChange).not.toHaveBeenCalled()
  })
})
