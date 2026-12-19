import { fireEvent, render, screen, within } from '@testing-library/react'
import { vi } from 'vitest'
import { ExploreView } from './ExploreView'
import { THIRTY_DAYS } from './explore-view.clock.constants'
import { exploreHub } from './explore-view.fixtures'

/** Shows the view over an invented record, opened on `filter`, and waits for its first rows. */
export async function open(
  filter = THIRTY_DAYS as Parameters<typeof ExploreView>[0]['filter'],
  hub = exploreHub()
) {
  const onBack = vi.fn()
  const onOpenAnalysis = vi.fn()
  render(<ExploreView filter={filter} onBack={onBack} onOpenAnalysis={onOpenAnalysis} />)
  await screen.findByRole('table')
  return { hub, onBack, onOpenAnalysis }
}

/** The text of the cells of each body row of the table on screen. */
export function rows(): string[][] {
  return within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent ?? '')
    )
}

/** Opens Add filter, picks `field` and then `value` (or types it), and presses Add. */
export async function addFilter(field: string, value: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Add filter' }))
  fireEvent.click(await screen.findByRole('combobox', { name: 'Field' }))
  fireEvent.click(await screen.findByRole('option', { name: field }))
  const input = screen.queryByRole('spinbutton')
  if (input) fireEvent.change(input, { target: { value } })
  else {
    fireEvent.click(await screen.findByRole('combobox', { name: 'Value' }))
    fireEvent.click(await screen.findByRole('option', { name: value }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
}
