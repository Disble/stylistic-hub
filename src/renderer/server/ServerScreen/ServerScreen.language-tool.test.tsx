// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LanguageToolStatus } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { ServerScreen } from './ServerScreen'

afterEach(cleanup)

/** A Server screen over a hub whose LanguageTool stands at `status`; returns the push and the retry spy. */
function renderServer(status: LanguageToolStatus) {
  let push: (status: LanguageToolStatus) => void = () => undefined
  const retry = vi.fn(async (): Promise<LanguageToolStatus> => ({ state: 'ready' }))
  window.hub = fakeHub({
    languageTool: { status: async () => status, retry, onStatus: (l) => ((push = l), () => undefined) }
  })
  render(<ServerScreen onOpen={() => undefined} />)
  return { retry, push: (next: LanguageToolStatus) => act(() => push(next)) }
}

/** The fourth card, once the screen has read the status. */
const card = async () =>
  within(await screen.findByRole('region', { name: 'Services' })).getByRole('article', {
    name: 'Spelling and grammar'
  })

describe('ServerScreen, the spelling and grammar card', () => {
  it('says what it is, and that nothing was downloaded yet', async () => {
    renderServer({ state: 'absent' })

    const text = (await card()).textContent
    expect(text).toContain('Not downloaded')
    expect(text).toContain('LanguageTool 6.6 with Java 21 · on this computer')
    expect(text).toContain('Checks spelling and grammar before the AI review. About 300 MB, downloaded once.')
    expect(within(await card()).queryByRole('progressbar')).toBeNull()
  })

  it('shows the percentage and a bar while downloading, and Ready when done', async () => {
    const { push } = renderServer({
      state: 'downloading',
      receivedBytes: 124_000_000,
      totalBytes: 301_000_000
    })

    expect((await card()).textContent).toContain('Downloading 41%')
    expect(within(await card()).getByRole('progressbar')).toBeTruthy()

    push({ state: 'ready' })
    expect((await card()).textContent).toContain('Ready')
    expect(within(await card()).queryByRole('progressbar')).toBeNull()
  })

  it('shows why it failed, and tries again on the button', async () => {
    const { retry } = renderServer({ state: 'failed', reason: 'connection timed out' })

    const failed = await card()
    expect(failed.textContent).toContain('Failed')
    expect(failed.textContent).toContain('Download failed: connection timed out.')
    fireEvent.click(within(failed).getByRole('button', { name: 'Try again' }))

    expect(retry).toHaveBeenCalledOnce()
  })
})
