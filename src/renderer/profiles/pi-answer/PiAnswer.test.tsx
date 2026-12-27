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

  it('shows a proposal as words only when there is nothing to keep or undo with', () => {
    render(<PiAnswer thread={{ ...NEW_THREAD, status: 'proposal', summary: 'First try.' }} />)
    expect(screen.getByText('First try.')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows a revised proposal as words, and an error as a message', () => {
    answer({ status: 'replaced', summary: 'Before the follow-up.' })
    expect(screen.getByText('Before the follow-up.')).toBeTruthy()
    cleanup()
    answer({ status: 'error', error: 'The model is busy.' })
    expect(screen.getByText('The model is busy.')).toBeTruthy()
  })

  it('counts what was kept, in the singular for one change', () => {
    answer({ status: 'kept', changes: 1 })
    expect(screen.getByText('I changed the profile.')).toBeTruthy()
    expect(screen.getByText('Kept · 1 change')).toBeTruthy()
  })

  it('says a proposal was undone, under what it proposed', () => {
    answer({ status: 'undone', summary: 'Cambié la regla.' })
    expect(screen.getByText('Cambié la regla.')).toBeTruthy()
    expect(screen.getByText('Undone')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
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
