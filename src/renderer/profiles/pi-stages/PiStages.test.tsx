// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PiStageRecord } from '../use-pi-thread'
import { PiStages } from './PiStages'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** Renders the stages of an exchange. */
function show(stages: PiStageRecord[], options: { working: boolean; thinking?: string }) {
  render(<PiStages stages={stages} thinking={options.thinking ?? ''} working={options.working} />)
}

describe('PiStages', () => {
  it('shows the stage Pi is in with how long it has been in it, counting up', () => {
    vi.useFakeTimers({ now: 100_000 })
    show([{ stage: 'waiting', startedAt: 100_000 }], { working: true })
    expect(screen.getByText('Waiting for the model…')).toBeTruthy()
    expect(screen.getByText('0.0 s')).toBeTruthy()

    act(() => void vi.advanceTimersByTime(12_500))

    expect(screen.getByText('12 s')).toBeTruthy()
  })

  it('lists the finished stages, each with how long it took, above the live one', () => {
    show(
      [
        { stage: 'reading', startedAt: 0, endedAt: 400 },
        { stage: 'thinking', startedAt: 400, endedAt: 12_400 },
        { stage: 'writing', startedAt: 12_400 }
      ],
      { working: true }
    )

    const items = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(items).toEqual(['Read the profile · 0.4 s', 'Thought for 12 s'])
    expect(screen.getByText('Writing the changes…')).toBeTruthy()
  })

  it('shows every stage as finished once Pi has stopped working', () => {
    show(
      [
        { stage: 'reading', startedAt: 0, endedAt: 400 },
        { stage: 'checking', startedAt: 400, endedAt: 900 }
      ],
      { working: false }
    )

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Read the profile · 0.4 s',
      'Checked the changes · 0.5 s'
    ])
    expect(screen.queryByText(/…$/)).toBeNull()
  })

  it('keeps what the model thought in a section that starts closed', () => {
    show([{ stage: 'thinking', startedAt: 0 }], { working: true, thinking: 'Voseo: vos tenés.' })

    const section = screen.getByText('Thinking').closest('details')
    expect(section?.open).toBe(false)
    expect(section?.textContent).toContain('Voseo: vos tenés.')
  })

  it('offers no thinking section when the provider sent no thinking', () => {
    show([{ stage: 'writing', startedAt: 0 }], { working: true })

    expect(screen.queryByText('Thinking')).toBeNull()
  })

  it('does not announce the clock, only the stage', () => {
    show([{ stage: 'waiting', startedAt: Date.now() }], { working: true })

    expect(screen.getByText('0.0 s').getAttribute('aria-hidden')).toBe('true')
  })
})
