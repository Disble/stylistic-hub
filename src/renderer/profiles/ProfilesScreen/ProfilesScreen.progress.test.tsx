// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { fakeHub, proposalGate } from '../../fake-hub'
import { ProfilesScreen } from './ProfilesScreen'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** A document with a stored profile. */
const HOUSE: ProfileDocument = {
  id: 'd1',
  title: 'La casa del río',
  genre: 'narrativa-literaria',
  profile: { markdown: '# Perfil\n\n- No explicitar sujetos.\n', updatedAt: '2026-12-10T09:00:00.000Z' }
}

/** Shows the screen over a hub whose proposal the test moves by hand. */
async function openWithGate() {
  const gate = proposalGate()
  window.hub = fakeHub({
    profiles: { list: async () => [HOUSE], get: async () => HOUSE, propose: gate.propose }
  })
  render(<ProfilesScreen />)
  await screen.findByRole('textbox', { name: 'Profile' })
  return gate
}

/** Sends a request to Pi as the user would. */
function ask(request: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Message to Pi' }), { target: { value: request } })
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))
}

/** What the stage list shows: the finished stages, then the live one's label. */
function stages() {
  const finished = screen.queryAllByRole('listitem').map((item) => item.textContent)
  return {
    finished,
    live: [...screen.getByRole('status').querySelectorAll('span')].find((span) =>
      span.textContent?.endsWith('…')
    )?.textContent
  }
}

describe('ProfilesScreen: what Pi is doing', () => {
  it('moves through the stages Pi reports and keeps the finished ones, with how long each took', async () => {
    const gate = await openWithGate()
    // Freeze the clock before the request starts, so the first stage's time is only the 400 ms below.
    vi.useFakeTimers({ now: Date.now() })
    ask('Quita lo repetido')
    expect(screen.getByRole('status').textContent).toContain('Reading the profile…')

    act(() => {
      vi.advanceTimersByTime(400)
      gate.report({ type: 'stage', stage: 'waiting' })
      vi.advanceTimersByTime(2000)
      gate.report({ type: 'stage', stage: 'thinking' })
      gate.report({ type: 'thinking', text: 'Hay dos reglas iguales.' })
      vi.advanceTimersByTime(12_000)
      gate.report({ type: 'stage', stage: 'writing' })
    })

    expect(stages()).toEqual({
      finished: ['Read the profile · 0.4 s', 'Waited for the model · 2.0 s', 'Thought for 12 s'],
      live: 'Writing the changes…'
    })
  })

  it('keeps what Pi did above its answer once it has answered', async () => {
    const gate = await openWithGate()
    ask('Quita lo repetido')
    act(() => {
      gate.report({ type: 'stage', stage: 'waiting' })
      gate.report({ type: 'stage', stage: 'writing' })
      gate.report({ type: 'stage', stage: 'checking' })
    })

    await act(async () => gate.finish({ markdown: HOUSE.profile.markdown, summary: 'Nada que quitar.' }))

    expect(screen.getByText('Nada que quitar.')).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((item) => item.textContent?.split(' · ')[0])).toEqual([
      'Read the profile',
      'Waited for the model',
      'Wrote the changes',
      'Checked the changes'
    ])
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('opens the thinking only when the reader asks, and shows it as the model said it', async () => {
    const gate = await openWithGate()
    ask('Quita lo repetido')
    act(() => {
      gate.report({ type: 'stage', stage: 'thinking' })
      gate.report({ type: 'thinking', text: 'Primero ' })
      gate.report({ type: 'thinking', text: 'las reglas.' })
    })

    const section = screen.getByText('Thinking').closest('details')!
    expect(section.open).toBe(false)
    expect(section.textContent).toContain('Primero las reglas.')
  })

  it('never advances a stage because time passed: with no event, Pi stays where it was', async () => {
    const gate = await openWithGate()
    vi.useFakeTimers({ now: Date.now() })
    ask('Quita lo repetido')
    act(() => gate.report({ type: 'stage', stage: 'waiting' }))

    act(() => void vi.advanceTimersByTime(90_000))

    expect(stages().live).toBe('Waiting for the model…')
    expect(screen.getByText('1 min 30 s')).toBeTruthy()
  })

  it('shows a server that reports no stages as one working step', async () => {
    const gate = await openWithGate()
    ask('Quita lo repetido')

    act(() => gate.report({ type: 'stage', stage: 'working' }))

    expect(stages().live).toBe('Working…')
  })

  it('ends the stages with the error in the reply when the request fails midway', async () => {
    const gate = await openWithGate()
    ask('Quita lo repetido')
    act(() => gate.report({ type: 'stage', stage: 'thinking' }))

    await act(async () => gate.fail(new Error('The model request failed: 529')))

    expect(screen.getByText('The model request failed: 529')).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByText('Thinking…')).toBeNull()
  })

  it("answers a follow-up with its own stages, not the earlier exchange's", async () => {
    const gate = await openWithGate()
    ask('Primero')
    act(() => gate.report({ type: 'stage', stage: 'writing' }))
    await act(async () =>
      gate.finish({ markdown: '# Perfil\n\n- Otra regla.\n', summary: 'Cambié una regla.' })
    )

    ask('Segundo')

    expect(screen.getByRole('status').textContent).toContain('Reading the profile…')
    expect(screen.getAllByText('Wrote the changes', { exact: false })).toHaveLength(1)
  })
})
