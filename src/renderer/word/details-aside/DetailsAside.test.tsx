// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WordStatus } from '../../../shared/bridge'
import { DetailsAside } from './DetailsAside'

afterEach(cleanup)

/** Word with the add-in registered. */
const REGISTERED: WordStatus = { available: true, caTrusted: true, addinRegistered: true, version: '1.2.3.4' }

describe('DetailsAside', () => {
  it('lists the facts, with a dash when the version is unknown, and no actions before it is added', () => {
    const { rerender } = render(
      <DetailsAside
        status={{ available: true, caTrusted: false, addinRegistered: false }}
        address="https://localhost:1"
        busy={undefined}
        onAction={vi.fn()}
      />
    )
    expect(screen.getByText('https://localhost:1/api')).toBeTruthy()
    expect(screen.getByText('—')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Repair installation' })).toBeNull()
    rerender(
      <DetailsAside status={REGISTERED} address="https://localhost:1" busy={undefined} onAction={vi.fn()} />
    )
    expect(screen.getByText('1.2.3.4')).toBeTruthy()
  })

  it('repairs or removes once added', () => {
    const onAction = vi.fn()
    render(<DetailsAside status={REGISTERED} address="a" busy={undefined} onAction={onAction} />)
    fireEvent.click(screen.getByRole('button', { name: 'Repair installation' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove from Word' }))
    expect(onAction.mock.calls).toEqual([['connect'], ['disconnect']])
  })

  it('disables the actions while one runs', () => {
    render(<DetailsAside status={REGISTERED} address="a" busy="connect" onAction={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Repair installation' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: 'Remove from Word' }).hasAttribute('disabled')).toBe(true)
  })
})
