// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { StatePill } from './StatePill'

afterEach(cleanup)

describe('StatePill', () => {
  it.each(['success', 'brand', 'danger', 'neutral'] as const)(
    'says its word beside a decorative dot, in tone %s',
    (tone) => {
      render(<StatePill text="In progress" tone={tone} />)

      expect(
        screen.getByText('In progress').parentElement?.querySelector('[aria-hidden="true"]')
      ).toBeTruthy()
    }
  )
})
