// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RunningAnalysis } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { card, pipeline, step } from './workflow-screen.fixtures'
import { WorkflowScreen } from './WorkflowScreen'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

/** Eight chunks: two done, one running, five queued; the Style review (`review`) step is the one working. */
const RUNNING: RunningAnalysis = {
  id: 'run-1',
  documentTitle: 'Chapter 3',
  chunks: [
    { status: 'completed' },
    { status: 'completed' },
    { status: 'running' },
    ...Array.from({ length: 5 }, () => ({ status: 'queued' }))
  ],
  progress: { pass: 'review', section: 'writing' }
}

/** The pipeline of the fixtures with a first analysis step, as the server runs it before the AI ones. */
const VIEW = pipeline(step('checks', 'analysis', 20, { fixed: true }))

/** Shows the screen on a hub whose running analyses are what `answers` returns, one answer per poll. */
async function showLive(answers: RunningAnalysis[][]) {
  const running = vi.fn(
    async () => answers[Math.min(running.mock.calls.length - 1, answers.length - 1)] ?? []
  )
  window.hub = fakeHub({ pipeline: { get: async () => VIEW }, analyses: { running } })
  const view = render(<WorkflowScreen onOpenProvider={vi.fn()} />)
  await screen.findByRole('list', { name: 'Workflow steps, in order' })
  return { running, view }
}

/** Lets one second go by, and the poll it starts answer. */
const tick = () => act(async () => void (await vi.advanceTimersByTimeAsync(1000)))

describe('a running analysis', () => {
  it('says which section it is in, and that Word stays usable', async () => {
    await showLive([[RUNNING]])

    const banner = await screen.findByRole('status')
    expect(banner.textContent).toBe('Analyzing “Chapter 3” · section 3 of 8. You can keep writing in Word.')
  })

  it('falls back to "your document" when the document has no title', async () => {
    await showLive([[{ ...RUNNING, documentTitle: null }]])

    expect((await screen.findByRole('status')).textContent).toBe(
      'Analyzing your document · section 3 of 8. You can keep writing in Word.'
    )
  })

  it('badges the steps by group and order, with the Working one on its progress', async () => {
    await showLive([[RUNNING]])
    await screen.findByRole('status')

    const badge = (id: string) => within(card(id)).queryByText(/^(Done|Working|Next|Later)$/)?.textContent
    expect([badge('input'), badge('checks'), badge('prefs'), badge('review'), badge('output')]).toEqual([
      'Done',
      'Done',
      'Done',
      'Working',
      'Next'
    ])
    expect([badge('feedback'), badge('chat'), badge('future')]).toEqual(['Later', undefined, undefined])
  })

  it('shows the section and a bar of 3 in 8 on the working card only', async () => {
    await showLive([[RUNNING]])
    await screen.findByRole('status')

    expect(within(card('review')).getByText(/^\S+ · section 3 of 8$/)).toBeTruthy()
    expect(within(card('review')).getByTestId('live-bar').style.width).toBe('37%')
    expect(within(card('prefs')).queryByText(/section/)).toBeNull()
    expect(within(card('prefs')).queryByTestId('live-bar')).toBeNull()
  })

  it('tells the panel that changes apply to the next analysis', async () => {
    await showLive([[RUNNING]])
    await screen.findByRole('status')
    fireEvent.click(card('review'))

    const panel = screen.getByRole('complementary', { name: 'Step details' })
    expect(
      within(panel).getByText('An analysis is running. Changes you make here apply to the next one.')
    ).toBeTruthy()
  })

  it('works on the first analysis step while the analysis reports no progress', async () => {
    await showLive([[{ ...RUNNING, progress: null }]])
    await screen.findByRole('status')

    expect(within(card('checks')).getByText('Working')).toBeTruthy()
  })

  it('takes the first of several running analyses', async () => {
    await showLive([[RUNNING, { ...RUNNING, documentTitle: 'Chapter 9' }]])

    expect((await screen.findByRole('status')).textContent).toContain('Chapter 3')
  })

  it('shows nothing live while no analysis runs', async () => {
    await showLive([[]])

    expect(screen.queryByRole('status')).toBeNull()
    expect(within(card('review')).queryByText(/section/)).toBeNull()
    expect(screen.queryByText(/An analysis is running/)).toBeNull()
  })
})

describe('polling', () => {
  it('drops the live state at the next poll that finds none', async () => {
    await showLive([[RUNNING], []])
    await screen.findByRole('status')

    await tick()

    expect(screen.queryByRole('status')).toBeNull()
    expect(within(card('review')).queryByText('Working')).toBeNull()
  })

  it('follows the section as the next poll answers it', async () => {
    const next = { ...RUNNING, chunks: RUNNING.chunks.map((c, i) => (i === 2 ? { status: 'completed' } : c)) }
    await showLive([[RUNNING], [next]])
    await screen.findByRole('status')

    await tick()

    expect(screen.getByRole('status').textContent).toContain('section 4 of 8')
  })

  it('drops the live state when the server cannot be asked', async () => {
    const running = vi.fn().mockResolvedValueOnce([RUNNING]).mockRejectedValue(new Error('down'))
    window.hub = fakeHub({ pipeline: { get: async () => VIEW }, analyses: { running } })
    render(<WorkflowScreen onOpenProvider={vi.fn()} />)
    await screen.findByRole('status')

    await tick()

    expect(screen.queryByRole('status')).toBeNull()
  })

  it('asks once a second, and stops when the screen is gone', async () => {
    const { running, view } = await showLive([[]])
    await tick()
    await tick()
    expect(running.mock.calls.length).toBeGreaterThanOrEqual(3)

    view.unmount()
    const asked = running.mock.calls.length
    await tick()
    await tick()

    expect(running).toHaveBeenCalledTimes(asked)
  })
})
