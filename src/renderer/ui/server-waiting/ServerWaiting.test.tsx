// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ServerWaiting } from './ServerWaiting'

afterEach(cleanup)

describe('ServerWaiting', () => {
  it('reads out what the hub waits for as a status, with the mark hidden from assistive technology', () => {
    render(<ServerWaiting label="Starting the hub server…" />)

    const status = screen.getByRole('status')
    expect(status.textContent).toBe('Starting the hub server…')
    expect(status.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })
})
