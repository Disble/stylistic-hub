// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { DocumentPicker } from './DocumentPicker'

afterEach(cleanup)

/** A titled document with a stored profile. */
const HOUSE: ProfileDocument = {
  id: 'd1',
  title: 'La casa del río',
  genre: 'narrativa-literaria',
  profile: { markdown: '', updatedAt: null }
}

describe('DocumentPicker', () => {
  it('draws the open document as its title and, apart, its genre and update, over a native list', () => {
    const { container } = render(
      <DocumentPicker documents={[HOUSE]} selectedId="d1" onSelect={vi.fn()} onRename={vi.fn()} />
    )

    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe(
      'La casa del ríoNarrativa · nothing learned yet'
    )
    expect(screen.getByRole('combobox', { name: 'Document' })).toBeTruthy()
  })

  it('draws an empty face for an id the list does not hold', () => {
    const { container } = render(
      <DocumentPicker documents={[HOUSE]} selectedId="missing" onSelect={vi.fn()} onRename={vi.fn()} />
    )

    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('')
  })
})
