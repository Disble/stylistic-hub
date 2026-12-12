// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { NEW_THREAD, type PiThread } from '../use-pi-thread'
import { PiAnswer } from './PiAnswer'

afterEach(cleanup)

/** Pi's answer for a thread in `status`, with the rest of its fields overridden. */
function answer(thread: Partial<PiThread>) {
  render(<PiAnswer thread={{ ...NEW_THREAD, ...thread }} onKeep={() => undefined} onUndo={() => undefined} />)
}

describe('PiAnswer', () => {
  it('says what it is doing while it reads', () => {
    answer({ status: 'asking' })
    expect(screen.getByRole('status').textContent).toBe('Reading the profile…')
  })

  it('offers Keep and Undo for a proposal, with a fallback when Pi gave no summary', () => {
    answer({ status: 'proposal' })
    expect(screen.getByText('I changed the profile. The changes are marked in the text.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Keep' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy()
  })

  it('counts what was kept, in the singular for one change', () => {
    answer({ status: 'kept', changes: 1 })
    expect(screen.getByText('I changed the profile.')).toBeTruthy()
    expect(screen.getByText('Kept · 1 change')).toBeTruthy()
  })

  it('says it found nothing to change when it gave no summary', () => {
    answer({ status: 'unchanged' })
    expect(screen.getByText('I found nothing to change.')).toBeTruthy()
  })

  it('shows nothing for a thread that has not started', () => {
    answer({ status: 'idle' })
    expect(document.body.textContent).toBe('')
  })
})
