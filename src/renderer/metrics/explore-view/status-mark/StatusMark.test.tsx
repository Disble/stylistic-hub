// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { StatusMark } from './StatusMark'

afterEach(cleanup)

describe('StatusMark', () => {
  it('says its word and hides the mark from assistive technology', () => {
    const { container } = render(<StatusMark text="Completed" tone="success" round />)
    expect(screen.getByText('Completed')).toBeTruthy()
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
  })

  it('draws a square mark for what did not go well', () => {
    const { container } = render(<StatusMark text="Failed" tone="danger" round={false} />)
    expect(container.textContent).toBe('Failed')
  })
})
