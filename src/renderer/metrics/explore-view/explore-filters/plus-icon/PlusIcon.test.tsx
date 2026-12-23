// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PlusIcon } from './PlusIcon'

afterEach(cleanup)

describe('PlusIcon', () => {
  it('draws a decorative plus the mockup draws', () => {
    const { container } = render(<PlusIcon />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(svg.getAttribute('stroke-width')).toBe('1.4')
  })
})
