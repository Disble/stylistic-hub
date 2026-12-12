// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { fakeHub, RESTARTING, RUNNING, serverLifecycle, STARTING, UNREACHABLE_MESSAGE } from '../../fake-hub'
import { ProfilesScreen } from './ProfilesScreen'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** A titled document with a stored profile. */
const HOUSE: ProfileDocument = {
  id: 'd1',
  title: 'La casa del río',
  genre: 'narrativa-literaria',
  profile: { markdown: '# Perfil\n\n## PATRONES VIVOS\n\n', updatedAt: null }
}

/** Opens the screen over `lifecycle`, where `list` answers `answers` in turn (the last one repeats). */
function open(lifecycle: ReturnType<typeof serverLifecycle>, answers: Array<ProfileDocument[] | Error>) {
  const list = vi.fn(async () => {
    const answer = answers.length > 1 ? answers.shift()! : answers[0]!
    if (answer instanceof Error) throw answer
    return answer
  })
  window.hub = fakeHub({ server: lifecycle.server, profiles: { list, get: async () => HOUSE } })
  render(<ProfilesScreen />)
  return list
}

describe('the Profiles screen and the local server', () => {
  it('waits for a server that is starting, then shows the documents with no action from the user', async () => {
    const lifecycle = serverLifecycle(STARTING)
    const list = open(lifecycle, [new Error(UNREACHABLE_MESSAGE), [HOUSE]])

    expect(await screen.findByText('Starting the hub server…')).toBeTruthy()
    expect(list).not.toHaveBeenCalled()
    expect(screen.queryByText(/No documents yet/)).toBeNull()

    act(() => lifecycle.set(RUNNING))

    expect(await screen.findByRole('textbox', { name: 'Profile' })).toBeTruthy()
    expect(screen.queryByText(/No documents yet/)).toBeNull()
    expect(screen.queryByText(/Error invoking remote method/)).toBeNull()
  })

  it('keeps waiting, with no error, while a running server still refuses connections, and tries again', async () => {
    vi.useFakeTimers()
    const lifecycle = serverLifecycle(RUNNING)
    const list = open(lifecycle, [new Error(UNREACHABLE_MESSAGE), [HOUSE]])

    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Starting the hub server…')).toBeTruthy()
    expect(screen.queryByText(/Error invoking remote method/)).toBeNull()
    expect(screen.queryByText(/No documents yet/)).toBeNull()

    await act(() => vi.advanceTimersByTimeAsync(5000))

    expect(list).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('textbox', { name: 'Profile' })).toBeTruthy()
  })

  it('reads the documents again when the server restarts while the screen is open', async () => {
    const lifecycle = serverLifecycle(RUNNING)
    const renamed = { ...HOUSE, title: 'La casa nueva' }
    const list = open(lifecycle, [[HOUSE], [renamed]])
    await screen.findByRole('textbox', { name: 'Profile' })
    expect(list).toHaveBeenCalledTimes(1)

    act(() => lifecycle.set(RESTARTING))
    expect(screen.getByRole('textbox', { name: 'Profile' })).toBeTruthy()
    act(() => lifecycle.set(RUNNING))

    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(2))
    expect(await screen.findByText(/^La casa nueva · /)).toBeTruthy()
  })

  it('says "No documents yet" only when the server answered with none', async () => {
    open(serverLifecycle(RUNNING), [[]])

    expect(await screen.findByText(/No documents yet/)).toBeTruthy()
  })

  it('shows another failure as an error without the IPC prefix, and tries again on request', async () => {
    const list = open(serverLifecycle(RUNNING), [
      new Error("Error invoking remote method 'hub:profiles:list': Error: The hub server answered 500."),
      [HOUSE]
    ])

    expect(await screen.findByText('The hub server answered 500.')).toBeTruthy()
    expect(screen.queryByText(/No documents yet/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('textbox', { name: 'Profile' })).toBeTruthy()
    expect(list).toHaveBeenCalledTimes(2)
  })
})
