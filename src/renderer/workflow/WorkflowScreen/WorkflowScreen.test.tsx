// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { aiStep, card, pipeline, show, step } from './workflow-screen.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

describe('WorkflowScreen layout', () => {
  it('draws the connected row in order, the analysis group boxed, and the learning group apart', async () => {
    show(pipeline())

    const row = await screen.findByRole('list', { name: 'Workflow steps, in order' })
    const analysis = within(row).getByRole('group', { name: 'ANALYSIS' })
    expect(
      within(analysis)
        .getAllByRole('button')
        .map((b) => b.textContent)
    ).toEqual([expect.stringContaining('Title of prefs'), expect.stringContaining('Title of review')])
    const titles = within(row)
      .getAllByRole('button')
      .map((b) => /Title of (\w+?)Summary/.exec(b.textContent ?? '')?.[1])
    expect(titles).toEqual(['input', 'prefs', 'review', 'output'])
    const learning = screen.getByRole('group', { name: 'LEARNING' })
    expect(within(learning).getByRole('button', { name: /Title of feedback/ })).toBeTruthy()
    expect(within(row).queryByRole('button', { name: /Title of feedback/ })).toBeNull()
  })

  it('draws ON REQUEST and a group it does not know as sections connected to nothing', async () => {
    show(pipeline())

    const row = await screen.findByRole('list', { name: 'Workflow steps, in order' })
    const request = screen.getByRole('group', { name: 'ON REQUEST' })
    expect(within(request).getByRole('button', { name: /Title of chat/ })).toBeTruthy()
    const unknown = screen.getByRole('group', { name: 'LONG TERM MEMORY' })
    expect(within(unknown).getByRole('button', { name: /Title of future/ })).toBeTruthy()
    expect(row.contains(request)).toBe(false)
    expect(row.contains(unknown)).toBe(false)
  })

  it('offers nothing to move, add, remove or turn off a step', async () => {
    show(pipeline())

    const diagram = (await screen.findByRole('list', { name: 'Workflow steps, in order' })).closest(
      'section'
    )!
    expect(within(diagram).queryByRole('switch')).toBeNull()
    expect(within(diagram).queryByRole('button', { name: /remove|add|turn off|zoom/i })).toBeNull()
  })
})

describe('StepCard', () => {
  it('shows the title, the summary and the model the step runs with', async () => {
    show(pipeline())

    const review = await screen.findByRole('button', { name: /Title of review/ })
    expect(within(review).getByText('Summary of review')).toBeTruthy()
    expect(within(review).getByText('GPT-5')).toBeTruthy()
  })

  it('says there is no model yet when no model exists', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, { model: { chosen: null, effective: null, fallback: false } })
      )
    )

    expect(
      within(await screen.findByRole('button', { name: /Title of review/ })).getByText('No model yet')
    ).toBeTruthy()
  })

  it('invites to adjust a step with options and says the rest is handled for you', async () => {
    show(pipeline())

    expect(
      within(await screen.findByRole('button', { name: /Title of review/ })).getByText('Adjust')
    ).toBeTruthy()
    expect(within(card('input')).getByText('Handled for you')).toBeTruthy()
    expect(within(card('input')).queryByText('Adjust')).toBeNull()
  })

  it('says how many instructions the step has', async () => {
    show(pipeline())

    expect(
      within(await screen.findByRole('button', { name: /Title of prefs/ })).getByText('2 instructions')
    ).toBeTruthy()
  })

  it('marks the AI steps that need a sign-in when no provider is signed in', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, {
          available: false,
          model: { chosen: null, effective: null, fallback: false }
        })
      )
    )

    expect(
      within(await screen.findByRole('button', { name: /Title of review/ })).getByText('Needs sign-in')
    ).toBeTruthy()
  })

  it('marks the selected card as current', async () => {
    show(pipeline())
    const review = await screen.findByRole('button', { name: /Title of review/ })

    fireEvent.click(review)

    expect(review.getAttribute('aria-current')).toBe('true')
    expect(card('input').getAttribute('aria-current')).toBeNull()
  })
})

describe('StepCard icon', () => {
  it('draws the icon the server names for the step, and a generic one for a name it does not know', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, { icon: 'sparkle' }),
        step('input', 'input', 10, { fixed: true, icon: 'rocket' }),
        step('output', 'output', 50, { fixed: true })
      )
    )

    const icon = async (id: string) =>
      (await screen.findByRole('button', { name: new RegExp(`Title of ${id}`) }))
        .querySelector('[data-icon]')
        ?.getAttribute('data-icon')

    expect(await icon('review')).toBe('sparkle')
    expect(await icon('input')).toBe('generic')
    expect(await icon('output')).toBe('generic')
  })
})

describe('StepPanel', () => {
  it('opens on the first step that can be adjusted, in pipeline order, and describes it', async () => {
    show(pipeline())

    const panel = await screen.findByRole('complementary', { name: 'Step details' })

    expect(within(panel).getByRole('heading', { name: 'Title of prefs' })).toBeTruthy()
    expect(within(panel).getByText('Description of prefs')).toBeTruthy()
    expect(card('prefs').getAttribute('aria-current')).toBe('true')
    expect(screen.queryByText('Pick a step to see how it works.')).toBeNull()
  })

  it('opens on the first step in order when none can be adjusted', async () => {
    show({ schemaVersion: 1, steps: [step('b', 'output', 20), step('a', 'input', 10)], fastMode: false })

    const panel = await screen.findByRole('complementary', { name: 'Step details' })

    expect(within(panel).getByRole('heading', { name: 'Title of a' })).toBeTruthy()
  })

  it('shows another step in the panel once its card is picked', async () => {
    show(pipeline())
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    const panel = screen.getByRole('complementary', { name: 'Step details' })
    expect(within(panel).getByRole('heading', { name: 'Title of review' })).toBeTruthy()
    expect(within(panel).getByText('Description of review')).toBeTruthy()
  })

  it('explains why a fixed step cannot be changed', async () => {
    show(pipeline())
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('input'))

    const panel = screen.getByRole('complementary', { name: 'Step details' })
    expect(within(panel).getByText("Why can't I change this?")).toBeTruthy()
    expect(within(panel).queryByRole('button', { name: 'Change for this step' })).toBeNull()
  })

  it('says why a step cannot run when no provider is signed in', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, {
          available: false,
          unavailableReason: 'Sign in to an AI provider to use this step.',
          model: { chosen: null, effective: null, fallback: false }
        })
      )
    )
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    expect(
      within(screen.getByRole('complementary')).getByText('Sign in to an AI provider to use this step.')
    ).toBeTruthy()
  })

  it('says the unknown option kinds of a newer server cannot be changed here', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, {
          options: [{ id: 'novel', kind: 'unknown', label: 'Novel setting' }]
        })
      )
    )
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    expect(within(screen.getByRole('complementary')).getByText('Update the hub to change this.')).toBeTruthy()
  })
})

describe('model control', () => {
  it('shows the model, whose subscription it is and that every AI step shares it', async () => {
    show(pipeline())
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    const panel = screen.getByRole('complementary', { name: 'Step details' })
    expect(within(panel).getByText('GPT-5')).toBeTruthy()
    expect(within(panel).getByText('Your OpenAI subscription · same as every AI step')).toBeTruthy()
  })

  it('does not say the model is shared when the AI steps use different ones', async () => {
    show(
      pipeline(
        aiStep('feedback', 'learning', 60, {
          model: { chosen: 'anthropic/claude', effective: 'anthropic/claude', fallback: false }
        })
      )
    )
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    expect(within(screen.getByRole('complementary')).getByText('Your OpenAI subscription')).toBeTruthy()
  })

  it('saves the model chosen for the step as provider/id', async () => {
    const setOption = vi.fn(async () => aiStep('review', 'analysis', 40))
    show(pipeline(), { setOption })
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('review'))
    const panel = screen.getByRole('complementary', { name: 'Step details' })

    const change = within(panel).getByRole('button', { name: 'Change for this step' })
    expect(change.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(change)
    expect(within(panel).getByRole('button', { name: 'Done' }).getAttribute('aria-expanded')).toBe('true')
    const box = within(panel).getByRole('combobox', { name: 'Model for this step only' })
    expect(box.getAttribute('placeholder')).toBe('Search your models')
    expect(within(panel).getByText('Hint of review')).toBeTruthy()
    fireEvent.click(box)
    fireEvent.click(screen.getByRole('option', { name: 'Claude Sonnet' }))

    await waitFor(() => expect(setOption).toHaveBeenCalledWith('review', 'model', 'anthropic/claude'))
  })

  it('goes back to the model of every step by saving none', async () => {
    const setOption = vi.fn(async () => aiStep('review', 'analysis', 40))
    show(
      pipeline(
        aiStep('review', 'analysis', 40, {
          model: { chosen: 'anthropic/claude', effective: 'anthropic/claude', fallback: false }
        })
      ),
      { setOption }
    )
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('review'))

    fireEvent.click(
      within(screen.getByRole('complementary')).getByRole('button', {
        name: 'Use the same model as every step'
      })
    )

    await waitFor(() => expect(setOption).toHaveBeenCalledWith('review', 'model', null))
  })

  it('says the chosen model is not available and which one the step uses', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, {
          model: { chosen: 'gone/model', effective: 'openai/gpt-5', fallback: true }
        })
      )
    )
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    expect(
      within(screen.getByRole('complementary')).getByText(
        'The model you chose for this step is not available, so it uses GPT-5.'
      )
    ).toBeTruthy()
  })
})

describe('text control', () => {
  it('saves the instructions when the field loses focus, and only when they changed', async () => {
    const setOption = vi.fn(async () => aiStep('prefs', 'analysis', 30))
    show(pipeline(), { setOption })
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('prefs'))
    const field = screen.getByRole('textbox', { name: 'Instructions, one per line' })

    fireEvent.blur(field)
    expect(setOption).not.toHaveBeenCalled()
    fireEvent.change(field, { target: { value: 'Be brief\nNo adverbs\nShort sentences' } })
    fireEvent.blur(field)

    await waitFor(() =>
      expect(setOption).toHaveBeenCalledWith('prefs', 'instructions', 'Be brief\nNo adverbs\nShort sentences')
    )
  })

  it('shows the example of the text option while the field is empty', async () => {
    const view = pipeline(
      aiStep('prefs', 'analysis', 30, {
        options: [
          {
            id: 'instructions',
            kind: 'text',
            label: 'Instructions',
            maxLength: 50,
            value: '',
            placeholder: 'Example: Be brief.'
          }
        ]
      })
    )
    show(view)

    const field = await screen.findByRole('textbox', { name: 'Instructions' })

    expect(field.getAttribute('placeholder')).toBe('Example: Be brief.')
  })

  it('counts the instructions as they are typed', async () => {
    show(pipeline())
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('prefs'))
    const panel = screen.getByRole('complementary', { name: 'Step details' })
    const field = within(panel).getByRole('textbox', { name: 'Instructions, one per line' })
    expect(within(panel).getByText('2 instructions')).toBeTruthy()

    fireEvent.change(field, { target: { value: '\n  \n' } })

    expect(within(panel).getByText('No instructions yet')).toBeTruthy()
  })
})

describe('toggles control', () => {
  it('shows a check the server sent no value for as off', async () => {
    const checks = step('checks', 'analysis', 20, {
      options: [
        {
          id: 'groups',
          kind: 'toggles',
          label: 'Checks',
          groups: [{ id: 'spelling', label: 'Spelling' }],
          value: {}
        }
      ]
    })
    show(pipeline(checks))
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('checks'))

    expect((screen.getByRole('switch', { name: 'Spelling' }) as HTMLInputElement).checked).toBe(false)
  })

  it('saves the whole record when one switch changes', async () => {
    const setOption = vi.fn(async () => step('checks', 'analysis', 20))
    const checks = step('checks', 'analysis', 20, {
      options: [
        {
          id: 'groups',
          kind: 'toggles',
          label: 'Checks',
          groups: [
            { id: 'spelling', label: 'Spelling' },
            { id: 'cliches', label: 'Overused phrases' }
          ],
          value: { spelling: true, cliches: true }
        }
      ]
    })
    show(pipeline(checks), { setOption })
    await screen.findByRole('list', { name: 'Workflow steps, in order' })
    fireEvent.click(card('checks'))

    fireEvent.click(screen.getByRole('switch', { name: 'Overused phrases' }))

    await waitFor(() =>
      expect(setOption).toHaveBeenCalledWith('checks', 'groups', { spelling: true, cliches: false })
    )
  })
})

describe('data flow', () => {
  it('says the text stays here for a step with no model', async () => {
    show(pipeline())
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('input'))

    expect(
      within(screen.getByRole('complementary')).getByText('Your text stays on this computer.')
    ).toBeTruthy()
  })

  it('names the provider the text is sent to', async () => {
    show(pipeline())
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    expect(within(screen.getByRole('complementary')).getByText('Your text is sent to OpenAI.')).toBeTruthy()
  })

  it('says the text stays here for a local model', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, {
          model: { chosen: 'local/llama', effective: 'local/llama', fallback: false }
        })
      )
    )
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    expect(
      within(screen.getByRole('complementary')).getByText(
        'Your text stays on this computer: this model runs here.'
      )
    ).toBeTruthy()
  })

  it('says where the text will go once a provider is signed in', async () => {
    show(
      pipeline(
        aiStep('review', 'analysis', 40, { model: { chosen: null, effective: null, fallback: false } })
      )
    )
    await screen.findByRole('list', { name: 'Workflow steps, in order' })

    fireEvent.click(card('review'))

    expect(
      within(screen.getByRole('complementary')).getByText('Your text will go to the provider you sign in to.')
    ).toBeTruthy()
  })
})
