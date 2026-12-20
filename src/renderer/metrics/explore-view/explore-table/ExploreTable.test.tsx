// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ExploreTable } from './ExploreTable'
import type { ExploreColumn, ExploreRow } from './explore-table.types'

afterEach(cleanup)

/** Three columns: two of text and an action a screen reader reads but the table does not show. */
const COLUMNS: ExploreColumn[] = [
  { key: 'name', label: 'Name', width: '40%', flags: [] },
  { key: 'state', label: 'State', width: '40%', flags: [] },
  { key: 'action', label: 'Action', width: '20%', flags: ['hidden'] }
]

/** Draws a table of `rows` under the invented columns. */
function draw(rows: ExploreRow[]) {
  render(<ExploreTable label="Things" columns={COLUMNS} rows={rows} sorted="name" />)
}

describe('ExploreTable', () => {
  it('draws the cells it always drew: a link, a status mark and a change', () => {
    const onOpen = vi.fn()
    draw([
      {
        key: 'a',
        cells: [
          { kind: 'link', text: 'First', onOpen },
          { kind: 'status', text: 'Fine', tone: 'success', round: true },
          { kind: 'change', from: 'old', to: 'new' }
        ]
      }
    ])

    fireEvent.click(screen.getByRole('button', { name: 'First' }))
    expect(onOpen).toHaveBeenCalledOnce()
    expect(screen.getByText('Fine').children).toHaveLength(1)
    expect(screen.getByText('old').parentElement?.textContent).toBe('old → new')
    expect(screen.getByRole('columnheader', { name: 'Name ↓' })).toBeTruthy()
  })

  it('draws a button that acts on its row, a quieter text, and a status with notes under its word', () => {
    const onOpen = vi.fn()
    draw([
      {
        key: 'a',
        cells: [
          { kind: 'muted', text: 'Set aside' },
          {
            kind: 'status',
            text: 'Not usable',
            tone: 'danger',
            round: false,
            strong: true,
            notes: ['One.', 'Two.']
          },
          { kind: 'action', text: 'Open', onOpen }
        ]
      }
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(onOpen).toHaveBeenCalledOnce()
    expect(screen.getByText('Set aside')).toBeTruthy()
    const state = screen.getByText('Not usable').closest('div')!
    expect(within(state).getByText('One.')).toBeTruthy()
    expect(within(state).getByText('Two.')).toBeTruthy()
  })

  it('draws a pill with its word, a text with a small line under it, and a primary action', () => {
    draw([
      {
        key: 'a',
        cells: [
          { kind: 'note', text: 'Name', note: 'Its note', strong: true },
          { kind: 'pill', text: 'In progress', tone: 'brand' },
          { kind: 'action', text: 'Open', primary: true, onOpen: vi.fn() }
        ]
      },
      {
        key: 'b',
        cells: [
          { kind: 'note', text: 'Plain' },
          { kind: 'pill', text: 'Closed', tone: 'success' },
          { kind: 'action', text: 'Open too', onOpen: vi.fn() }
        ]
      }
    ])

    expect(screen.getByText('Its note')).toBeTruthy()
    expect(screen.getByText('Plain').children).toHaveLength(0)
    expect(screen.getByText('In progress')).toBeTruthy()
    expect(screen.getByText('Closed')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Open' }).className).not.toBe(
      screen.getByRole('button', { name: 'Open too' }).className
    )
  })
})
