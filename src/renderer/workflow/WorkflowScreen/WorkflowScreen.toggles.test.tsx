// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { PipelineStep } from '../../../shared/bridge'
import { card, pipeline, show, step } from './workflow-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** A step with one toggles option: Spelling is on by default, Habits is off. */
function checks(value: Record<string, boolean>): PipelineStep {
  return step('checks', 'analysis', 20, {
    options: [
      {
        id: 'groups',
        kind: 'toggles',
        label: 'Checks',
        groups: [
          { id: 'spelling', label: 'Spelling', description: 'Misspelled words.', defaultOn: true },
          { id: 'habits', label: 'Habits', description: 'Repeated words.', defaultOn: false }
        ],
        value
      }
    ]
  })
}

/** Shows the screen with the step's panel open. */
async function open(value: Record<string, boolean>, setOption = vi.fn(async () => checks(value))) {
  show(pipeline(checks(value)), { setOption })
  await screen.findByRole('list', { name: 'Workflow steps, in order' })
  fireEvent.click(card('checks'))
  return setOption
}

describe('the card of a step with toggles', () => {
  it('says how many of its checks are on, without naming the step', async () => {
    show(pipeline(checks({ spelling: true, habits: true })))

    expect(
      within(await screen.findByRole('button', { name: /Title of checks/ })).getByText('2 of 2 checks on')
    ).toBeTruthy()
  })

  it('counts a group the server sent no value for at its default', async () => {
    show(pipeline(checks({})))

    expect(
      within(await screen.findByRole('button', { name: /Title of checks/ })).getByText('1 of 2 checks on')
    ).toBeTruthy()
  })
})

describe('toggles control', () => {
  it('gives each group a switch named by its label and described by its text', async () => {
    await open({ spelling: true, habits: false })

    const panel = screen.getByRole('complementary', { name: 'Step details' })
    const spelling = within(panel).getByRole('switch', { name: 'Spelling' }) as HTMLInputElement
    const description = document.getElementById(spelling.getAttribute('aria-describedby') ?? '')
    expect(description?.textContent).toBe('Misspelled words.')
    expect(spelling.checked).toBe(true)
    expect((within(panel).getByRole('switch', { name: 'Habits' }) as HTMLInputElement).checked).toBe(false)
  })

  it('shows a group the server sent no value for at its default', async () => {
    await open({})

    expect((screen.getByRole('switch', { name: 'Spelling' }) as HTMLInputElement).checked).toBe(true)
    expect((screen.getByRole('switch', { name: 'Habits' }) as HTMLInputElement).checked).toBe(false)
  })

  it('saves the whole record when one switch changes', async () => {
    const setOption = await open({ spelling: true, habits: false })

    fireEvent.click(screen.getByRole('switch', { name: 'Spelling' }))

    await waitFor(() =>
      expect(setOption).toHaveBeenCalledWith('checks', 'groups', { spelling: false, habits: false })
    )
  })

  it('disables Restore recommended settings while every group is at its default', async () => {
    await open({ spelling: true, habits: false })

    expect(
      (screen.getByRole('button', { name: 'Restore recommended settings' }) as HTMLButtonElement).disabled
    ).toBe(true)
  })

  it('restores every group to its default', async () => {
    const setOption = await open({ spelling: false, habits: true })
    const restore = screen.getByRole('button', { name: 'Restore recommended settings' }) as HTMLButtonElement
    expect(restore.disabled).toBe(false)

    fireEvent.click(restore)

    await waitFor(() =>
      expect(setOption).toHaveBeenCalledWith('checks', 'groups', { spelling: true, habits: false })
    )
  })
})
