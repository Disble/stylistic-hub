// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ButtonGroup } from './ButtonGroup'

afterEach(cleanup)

/** The two options of the Live/Source group. */
const OPTIONS = [
  { value: 'live', label: 'Live' },
  { value: 'source', label: 'Source' }
]

describe('ButtonGroup', () => {
  it('names the group, and marks the option in use as pressed and only that one', () => {
    render(<ButtonGroup aria-label="Editor view" options={OPTIONS} value="source" onChange={vi.fn()} />)
    const group = screen.getByRole('group', { name: 'Editor view' })
    expect(within(group).getByRole('button', { name: 'Source', pressed: true })).toBeTruthy()
    expect(within(group).getByRole('button', { name: 'Live', pressed: false })).toBeTruthy()
  })

  it('hands the value of the option picked to onChange', () => {
    const onChange = vi.fn()
    render(<ButtonGroup aria-label="Editor view" options={OPTIONS} value="live" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Source' }))
    expect(onChange).toHaveBeenCalledWith('source')
  })

  it('draws each size with a class of its own', () => {
    const { rerender } = render(
      <ButtonGroup aria-label="g" options={OPTIONS} value="live" onChange={vi.fn()} />
    )
    const medium = screen.getByRole('button', { name: 'Live' }).className
    rerender(<ButtonGroup aria-label="g" options={OPTIONS} value="live" onChange={vi.fn()} size="small" />)
    const small = screen.getByRole('button', { name: 'Live' }).className
    expect(small).not.toBe(medium)
    rerender(<ButtonGroup aria-label="g" options={OPTIONS} value="live" onChange={vi.fn()} size="large" />)
    const large = screen.getByRole('button', { name: 'Live' }).className
    expect(large).not.toBe(medium)
    expect(large).not.toBe(small)
  })
})
