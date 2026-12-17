// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LanguageToolStatus } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { HomeScreen } from './HomeScreen'

afterEach(cleanup)

/** The step's list item, once Home has read the status. */
const step = (state: string) =>
  screen.findByRole('listitem', { name: `Spelling and grammar checks ready · ${state}` })

/** A Home over a hub whose LanguageTool stands at `status`; returns the push and the retry spy. */
function renderHome(status: LanguageToolStatus) {
  let push: (status: LanguageToolStatus) => void = () => undefined
  const retry = vi.fn(async (): Promise<LanguageToolStatus> => ({ state: 'ready' }))
  window.hub = fakeHub({
    languageTool: { status: async () => status, retry, onStatus: (l) => ((push = l), () => undefined) }
  })
  render(<HomeScreen onOpen={() => undefined} />)
  return { retry, push: (next: LanguageToolStatus) => act(() => push(next)) }
}

describe('HomeScreen, the spelling and grammar step', () => {
  it('is a fourth step to do while nothing was downloaded', async () => {
    renderHome({ state: 'absent' })

    const item = await step('to do')
    expect(item.textContent).toBe('Spelling and grammar checks ready')
    expect(await screen.findByText('1 of 4 done')).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('shows the megabytes received of the total, and a bar, while downloading', async () => {
    const { push } = renderHome({ state: 'downloading', receivedBytes: 124_000_000, totalBytes: 301_000_000 })

    const item = await step('to do')
    expect(item.textContent).toContain('Downloading · 124 of 301 MB')
    const bar = screen.getByRole('progressbar')
    expect(bar.getAttribute('aria-valuenow')).toBe('124000000')
    expect(bar.getAttribute('aria-valuemax')).toBe('301000000')

    push({ state: 'downloading', receivedBytes: 200_000_000, totalBytes: 301_000_000 })
    expect((await step('to do')).textContent).toContain('Downloading · 200 of 301 MB')
  })

  it('shows why the download failed, and tries again on the button', async () => {
    const { retry } = renderHome({ state: 'failed', reason: 'connection timed out' })

    const item = await step('to do')
    expect(item.textContent).toContain('Download failed: connection timed out.')
    expect(screen.queryByRole('progressbar')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(retry).toHaveBeenCalledOnce()
  })

  it('is done once ready, counted in the caption, with nothing else to show', async () => {
    const { push } = renderHome({ state: 'downloading', receivedBytes: 1, totalBytes: 2 })
    await step('to do')

    push({ state: 'ready' })

    expect((await step('done')).textContent).toBe('Spelling and grammar checks ready')
    expect(await screen.findByText('2 of 4 done')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('leaves the next-step card to the first three steps', async () => {
    window.hub = fakeHub({
      languageTool: { status: async () => ({ state: 'absent' }) },
      provider: {
        list: async () => [{ id: 'p', name: 'P', configured: true, authMethods: [] }],
        getModel: async () => ({ provider: 'p', id: 'm', name: 'M' })
      },
      word: {
        status: async () => ({ available: true, caTrusted: true, addinRegistered: true, version: '1' })
      }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    expect((await screen.findByRole('region', { name: 'Next step' })).textContent).toContain(
      'Stylistic is ready in Word'
    )
    expect(screen.getByText('3 of 4 done')).toBeTruthy()
  })
})
