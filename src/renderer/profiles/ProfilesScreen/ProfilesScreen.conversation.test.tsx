// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { fakeHub, proposalGate } from '../../fake-hub'
import { ProfilesScreen } from './ProfilesScreen'

afterEach(cleanup)

/** The text of the open profile. */
const MARKDOWN = '# Perfil\n\n- No explicitar sujetos.\n'

/** What Pi proposes for it. */
const PROPOSED = '# Perfil\n\n- Callar lo evidente.\n'

/** Two documents, so the conversation can be left. */
const DOCUMENTS: ProfileDocument[] = ['d1', 'd2'].map((id) => ({
  id,
  title: id,
  genre: 'general',
  profile: { markdown: MARKDOWN, updatedAt: '2026-12-10T09:00:00.000Z' }
}))

/** Shows the screen over a hub where Pi answers with `answers`, in order. */
async function open(...answers: ({ markdown: string; summary: string } | Error)[]) {
  const propose = vi.fn<typeof window.hub.profiles.propose>(async () => {
    const answer = answers.shift()!
    if (answer instanceof Error) throw answer
    return answer
  })
  window.hub = fakeHub({
    profiles: {
      list: async () => DOCUMENTS,
      get: async (id) => DOCUMENTS.find((item) => item.id === id)!,
      propose
    }
  })
  render(<ProfilesScreen />)
  await screen.findByRole('textbox', { name: 'Profile' })
  return propose
}

/** Sends `request` as the user would and waits for Pi's `reply`. */
async function ask(request: string, reply: string) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Message to Pi' }), { target: { value: request } })
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  await screen.findByText(reply)
}

/** Presses the button called `name`. */
function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

describe('ProfilesScreen: a conversation of several messages', () => {
  it('keeps the thread after an answer that changed nothing, and tells Pi what was said', async () => {
    const propose = await open(
      { markdown: MARKDOWN, summary: 'Porque el verbo ya lo dice.' },
      { markdown: MARKDOWN, summary: 'Un ejemplo.' }
    )

    await ask('¿Por qué esta regla?', 'Porque el verbo ya lo dice.')
    expect(propose.mock.calls[0]?.[2]).toBe('¿Por qué esta regla?')
    await ask('Dame un ejemplo', 'Un ejemplo.')

    expect(screen.getByText('¿Por qué esta regla?')).toBeTruthy()
    expect(screen.getByText('Porque el verbo ya lo dice.')).toBeTruthy()
    const [, markdown, request] = propose.mock.calls[1]!
    expect(markdown).toBe(MARKDOWN)
    expect(request).toContain('User: ¿Por qué esta regla?')
    expect(request).toContain('Porque el verbo ya lo dice.')
    expect(request.endsWith('The current request, the only one to carry out:\nDame un ejemplo')).toBe(true)
  })

  it('goes on after Keep, with the kept text as the profile', async () => {
    const propose = await open(
      { markdown: PROPOSED, summary: 'Cambié la regla.' },
      { markdown: PROPOSED, summary: 'Nada más.' }
    )
    await ask('Acórtala', 'Cambié la regla.')
    press('Keep')

    await ask('¿Algo más?', 'Nada más.')

    expect(screen.getByText('Acórtala')).toBeTruthy()
    expect(screen.getByText('Kept · 1 change')).toBeTruthy()
    const [, markdown, request] = propose.mock.calls[1]!
    expect(markdown).toBe(PROPOSED)
    expect(request).toContain('User: Acórtala\nPi (the user kept this change): Cambié la regla.')
  })

  it('goes on after Undo, with the untouched profile and the change marked as undone', async () => {
    const propose = await open(
      { markdown: PROPOSED, summary: 'Cambié la regla.' },
      { markdown: MARKDOWN, summary: 'Entendido.' }
    )
    await ask('Acórtala', 'Cambié la regla.')
    press('Undo')

    expect(screen.getByText('Acórtala')).toBeTruthy()
    expect(screen.getByText('Undone')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull()
    await ask('Mejor explícala', 'Entendido.')

    const [, markdown, request] = propose.mock.calls[1]!
    expect(markdown).toBe(MARKDOWN)
    expect(request).toContain(
      'User: Acórtala\nPi (the user undid this change; it is not in the profile): Cambié la regla.'
    )
  })

  it('undoes every exchange that built the open proposal, and no change kept before it', async () => {
    await open(
      { markdown: PROPOSED, summary: 'Primera.' },
      { markdown: `${PROPOSED}- Dos.\n`, summary: 'Segunda.' },
      { markdown: `${PROPOSED}- Tres.\n`, summary: 'Tercera.' }
    )
    await ask('uno', 'Primera.')
    press('Keep')
    await ask('dos', 'Segunda.')
    await ask('tres', 'Tercera.')

    press('Undo')

    expect(screen.getAllByText('Undone')).toHaveLength(2)
    expect(screen.getByText('Kept · 1 change')).toBeTruthy()
  })

  it('leaves a request that failed in the thread and out of what Pi is told', async () => {
    const propose = await open(new Error('The model is busy.'), { markdown: MARKDOWN, summary: 'Listo.' })
    await ask('Primero', 'The model is busy.')

    await ask('Segundo', 'Listo.')

    expect(screen.getByText('The model is busy.')).toBeTruthy()
    expect(propose.mock.calls[1]?.[2]).toBe('Segundo')
  })

  it('keeps separate conversations during navigation and routes a late reply to the right profile', async () => {
    const first = proposalGate()
    const propose = await open(
      { markdown: MARKDOWN, summary: 'Listo.' },
      { markdown: MARKDOWN, summary: 'Listo.' }
    )
    propose.mockImplementationOnce(first.propose)
    const switchTo = async (id: string) => {
      fireEvent.change(screen.getByRole('combobox', { name: 'Document' }), { target: { value: id } })
      await screen.findByRole('textbox', { name: 'Profile' })
    }
    fireEvent.change(screen.getByRole('textbox', { name: 'Message to Pi' }), {
      target: { value: 'Reglas de la casa' }
    })
    press('Send')
    await switchTo('d2')
    await ask('Reglas nuevas', 'Listo.')
    await act(async () => first.finish({ markdown: MARKDOWN, summary: 'Solo para la casa.' }))
    expect(screen.queryByText('Solo para la casa.')).toBeNull()
    await switchTo('d1')
    expect(screen.getByText('Solo para la casa.')).toBeTruthy()
    expect(screen.queryByText('Reglas nuevas')).toBeNull()
    cleanup()
    render(<ProfilesScreen />)
    await screen.findByRole('textbox', { name: 'Profile' })
    expect(screen.getByText('Reglas de la casa')).toBeTruthy()
    await ask('¿Cuáles?', 'Listo.')
    expect(propose.mock.calls[2]?.[2]).toContain('Solo para la casa.')
    expect(propose.mock.calls[2]?.[2]).not.toContain('Reglas nuevas')
    await switchTo('d2')
    expect(screen.getByText('Reglas nuevas')).toBeTruthy()
    expect(screen.queryByText('¿Cuáles?')).toBeNull()
  })

  it("does not take one profile's messages to another", async () => {
    const propose = await open(
      { markdown: MARKDOWN, summary: 'Del primero.' },
      { markdown: MARKDOWN, summary: 'Del segundo.' }
    )
    await ask('Primero', 'Del primero.')

    fireEvent.change(screen.getByRole('combobox', { name: 'Document' }), { target: { value: 'd2' } })
    await waitFor(() => expect(screen.queryByText('Del primero.')).toBeNull())
    await screen.findByRole('textbox', { name: 'Profile' })
    await ask('Segundo', 'Del segundo.')

    expect(propose.mock.calls[1]?.slice(0, 3)).toEqual(['d2', MARKDOWN, 'Segundo'])
  })
})
