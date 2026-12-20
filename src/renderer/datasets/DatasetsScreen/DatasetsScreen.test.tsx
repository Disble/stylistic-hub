// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { RUNNING, STARTING, fakeHub, serverLifecycle } from '../../fake-hub'
import { formatMoment } from '../../metrics/format'
import { datasetsHub } from '../recorded-parts/recorded-parts.fixtures'
import { DatasetsScreen } from './DatasetsScreen'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** The row of the table whose first cell says `name`. */
function row(name: string) {
  return screen.getAllByRole('row').find((entry) => within(entry).queryAllByText(name).length > 0)!
}

/** Shows the list and waits for it. */
async function list() {
  const reads = datasetsHub()
  render(<DatasetsScreen onOpenExperiment={vi.fn()} />)
  await screen.findByRole('table', { name: 'Recorded analyses' })
  return reads
}

/** Opens the analysis with every step recorded. */
async function open() {
  const reads = await list()
  fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))
  await screen.findByRole('group', { name: 'Part' })
  return reads
}

describe('DatasetsScreen: the list', () => {
  it('lists the recorded analyses with their figures and what the author decided', async () => {
    const { analyses } = await list()

    expect(analyses).toHaveBeenCalledOnce()
    expect(screen.getByRole('heading', { level: 1, name: 'Datasets' })).toBeTruthy()
    const cells = within(row('Chapter notes')).getAllByRole('cell')
    expect(cells.map((cell) => cell.textContent)).toEqual([
      'Chapter notes',
      formatMoment('2026-12-17T19:05:00.000Z'),
      '2',
      '3',
      '1 accepted · 1 rejected · 1 undecided',
      'All 4 steps',
      'Open'
    ])
    expect(screen.getByText('3 recorded analyses · 1 can be opened')).toBeTruthy()
  })

  it('sets aside an analysis whose steps are missing, saying what and where it failed', async () => {
    await list()

    const failed = within(row('Failed draft'))
    expect(failed.getByText('Not usable')).toBeTruthy()
    expect(failed.getByText('Correction and Save were not recorded.')).toBeTruthy()
    expect(failed.getByText('The analysis failed at part 1.')).toBeTruthy()
    expect(failed.getByText('Cannot be opened')).toBeTruthy()
    expect(failed.queryByRole('button', { name: 'Open' })).toBeNull()
  })

  it('says that nothing was recorded for an analysis kept from before the record, without asking for its steps', async () => {
    const { analysis } = await list()

    const old = within(row('No document'))
    expect(old.getByText('No step was recorded.')).toBeTruthy()
    expect(old.getByText('Analysed before the hub started recording steps.')).toBeTruthy()
    expect(analysis).not.toHaveBeenCalledWith('an-3')
  })

  it('says so when the record holds no analysis', async () => {
    window.hub = fakeHub()
    render(<DatasetsScreen />)

    expect(await screen.findByText('No analysis recorded yet')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('says how many of a longer record it shows', async () => {
    datasetsHub()
    const reads = window.hub.observability.analyses
    window.hub.observability.analyses = async (query) => ({ ...(await reads(query)), total: 120 })
    render(<DatasetsScreen />)

    expect(await screen.findByText('3 of 120 recorded analyses · 1 can be opened')).toBeTruthy()
  })

  it('shows why the record could not be read', async () => {
    window.hub = fakeHub({
      observability: {
        analyses: async () => {
          throw new Error('The record is locked.')
        }
      }
    })
    render(<DatasetsScreen />)

    expect(await screen.findByText('The record is locked.')).toBeTruthy()
  })

  it('waits for the server to run', async () => {
    const lifecycle = serverLifecycle(STARTING)
    datasetsHub({ server: lifecycle.server })
    render(<DatasetsScreen />)

    expect(await screen.findByText('Starting the hub server…')).toBeTruthy()
    act(() => lifecycle.set(RUNNING))

    expect(await screen.findByRole('table', { name: 'Recorded analyses' })).toBeTruthy()
  })
})

describe('DatasetsScreen: one analysis', () => {
  it('opens the analysis the author picked with its parts, the text marked and what was decided', async () => {
    const { analysis } = await open()

    expect(analysis).toHaveBeenCalledWith('an-1')
    expect(screen.getByRole('heading', { level: 1, name: 'Chapter notes' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Part 1/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: /^Part 2/ }).textContent).toBe('Part 21 suggestion')
    const text = screen.getByRole('region', { name: 'Text of part 1' })
    expect(text.textContent).toContain('Irene climbed up the hillclimbed the hillAccepted slowly.')
    expect(text.textContent).toContain('At the moment whenWhenRejected she reached the door')
    expect(within(text).getByText('1 accepted · 1 rejected · 0 undecided')).toBeTruthy()
    expect(screen.getByText(/Analysis of .* · 2 parts · 3 suggestions\./)).toBeTruthy()
  })

  it('selects a suggestion by clicking it and shows what it changes and who made it', async () => {
    await open()
    const side = () => within(screen.getByRole('region', { name: 'Selected suggestion' }))

    expect(side().getByText('Part 1, first paragraph')).toBeTruthy()
    expect(side().getByText('Accepted in Word')).toBeTruthy()
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Text of part 1' })).getByRole('button', {
        name: /At the moment when/
      })
    )

    expect(side().getByText('Part 1, second paragraph')).toBeTruthy()
    expect(side().getByText('At the moment when').textContent).toBe('At the moment when')
    expect(side().getByText('When')).toBeTruthy()
    expect(side().getByText('Rejected in Word')).toBeTruthy()
    expect(side().getByText('Correction')).toBeTruthy()
  })

  it('shows another part with its own text and suggestion, a comment having no replacement', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: /^Part 2/ }))

    expect(screen.getByRole('region', { name: 'Text of part 2' }).textContent).toContain(
      'A shortUndecided second part.'
    )
    const side = within(screen.getByRole('region', { name: 'Selected suggestion' }))
    expect(side.queryByText('Replacement')).toBeNull()
    expect(side.getByText('Not decided yet')).toBeTruthy()
    expect(side.getByText('Quick checks')).toBeTruthy()
  })

  it('says when a suggestion cannot be found in the recorded text', async () => {
    datasetsHub()
    render(<DatasetsScreen />)
    await screen.findByRole('table')
    const reads = window.hub.observability.analysis
    window.hub.observability.analysis = async (id) => {
      const detail = await reads(id)
      detail.suggestions[0]!.body = { ...detail.suggestions[0]!.body, context: 'Nowhere in the text.' }
      return detail
    }
    fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))

    expect(await screen.findByText('1 suggestion could not be found in the recorded text.')).toBeTruthy()
  })

  it('says when the record holds no part of the analysis', async () => {
    datasetsHub()
    render(<DatasetsScreen />)
    await screen.findByRole('table')
    window.hub.observability.analysis = async () => ({
      analysisId: 'an-1',
      status: null,
      documentKey: null,
      documentTitle: null,
      spans: [],
      suggestions: []
    })
    fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))

    expect(await screen.findByText('This analysis recorded no parts.')).toBeTruthy()
  })

  it('goes back to the list, which is as it was, by the breadcrumb', async () => {
    const { analyses } = await open()

    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('button', { name: 'Datasets' })
    )

    expect(screen.getByRole('table', { name: 'Recorded analyses' })).toBeTruthy()
    expect(analyses).toHaveBeenCalledOnce()
  })

  it('says why the analysis could not be read, with the way back', async () => {
    datasetsHub()
    render(<DatasetsScreen />)
    await screen.findByRole('table')
    window.hub.observability.analysis = async () => {
      throw new Error('The record is locked.')
    }
    fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))

    expect(await screen.findByText('The record is locked.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Datasets' }))
    expect(screen.getByRole('table', { name: 'Recorded analyses' })).toBeTruthy()
  })
})

describe('DatasetsScreen: one suggestion', () => {
  /** Opens the suggestion selected in the first part. */
  async function why() {
    const reads = await open()
    fireEvent.click(screen.getByRole('button', { name: 'See why it was suggested' }))
    await screen.findByRole('heading', { level: 1, name: 'Why it was suggested' })
    return reads
  }

  it('shows the suggestion, the step that produced it and what that step received and answered', async () => {
    await why()

    const card = within(screen.getByRole('region', { name: 'Suggestion' }))
    expect(card.getByText('Up is already in the verb.')).toBeTruthy()
    expect(card.getByText('Accepted in Word')).toBeTruthy()
    const step = within(screen.getByRole('region', { name: 'Producing step' }))
    expect(step.getByRole('heading', { name: 'Produced by step 4, Correction' })).toBeTruthy()
    expect(step.getByText('model-x')).toBeTruthy()
    expect(step.getByText('correction · a1b2c3d')).toBeTruthy()
    expect(step.getByText('9.8K in · 2.1K out')).toBeTruthy()
    expect(step.getByText('$0.09')).toBeTruthy()
    expect(step.getByText('2')).toBeTruthy()
    const io = within(screen.getByRole('region', { name: 'Step input and output' }))
    expect(io.getByRole('heading', { name: 'What Correction received' })).toBeTruthy()
    expect(io.getByText('You are a careful copy editor.')).toBeTruthy()
    expect(io.getByRole('heading', { name: 'What Correction answered' })).toBeTruthy()
    expect(io.getByText('Answer')).toBeTruthy()
  })

  it('shows the suggestion of a static finding as made by the quick checks, with no model figures', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: /^Part 2/ }))
    fireEvent.click(screen.getByRole('button', { name: 'See why it was suggested' }))

    const step = within(await screen.findByRole('region', { name: 'Producing step' }))
    expect(step.getByRole('heading', { name: 'Produced by step 2, Quick checks' })).toBeTruthy()
    expect(step.queryByText('Model')).toBeNull()
    expect(step.getByText('Suggestions, this part')).toBeTruthy()
  })

  it('says so when the record does not tie the suggestion to a step', async () => {
    datasetsHub()
    render(<DatasetsScreen />)
    await screen.findByRole('table')
    const reads = window.hub.observability.analysis
    window.hub.observability.analysis = async (id) => {
      const detail = await reads(id)
      detail.suggestions[0]!.spanId = null
      return detail
    }
    fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'See why it was suggested' }))

    expect(
      await screen.findByText('The record does not say which step produced this suggestion.')
    ).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Step input and output' })).toBeNull()
  })

  it('says what the record lacks of the step and of the suggestion instead of leaving it blank', async () => {
    datasetsHub()
    render(<DatasetsScreen />)
    await screen.findByRole('table')
    const reads = window.hub.observability.analysis
    window.hub.observability.analysis = async (id) => {
      const detail = await reads(id)
      for (const span of detail.spans) Object.assign(span, { model: null, promptVersion: null, cost: null })
      detail.suggestions[0]!.body = { ...detail.suggestions[0]!.body, justification: undefined }
      return detail
    }
    fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: 'See why it was suggested' }))

    const step = within(await screen.findByRole('region', { name: 'Producing step' }))
    expect(step.getAllByText('Not recorded')).toHaveLength(2)
    expect(step.queryByText('Cost, this part')).toBeNull()
    expect(within(screen.getByRole('region', { name: 'Suggestion' })).getByText('None recorded')).toBeTruthy()
  })

  it('copies the suggestion reference for the agent', async () => {
    await why()
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    expect(screen.getAllByText('s-1 · part 1')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Copy reference for your agent' }))

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('s-1'))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy()
  })

  it('offers Start experiment beside the reference copy, which still copies the suggestion id', async () => {
    await why()
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    expect(screen.getByRole('button', { name: 'Start experiment' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Copy reference for your agent' }))

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('s-1'))
  })

  it('goes back to the analysis with the same part and suggestion, or to the list, by the breadcrumb', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: /^Part 2/ }))
    fireEvent.click(screen.getByRole('button', { name: 'See why it was suggested' }))
    const crumbs = () => within(screen.getByRole('navigation', { name: 'Breadcrumb' }))

    fireEvent.click(crumbs().getByRole('button', { name: /Chapter notes/ }))
    expect(screen.getByRole('button', { name: /^Part 2/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('region', { name: 'Selected suggestion' }).textContent).toContain('Part 2')

    fireEvent.click(screen.getByRole('button', { name: 'See why it was suggested' }))
    fireEvent.click(crumbs().getByRole('button', { name: 'Datasets' }))
    expect(screen.getByRole('table', { name: 'Recorded analyses' })).toBeTruthy()
  })
})

describe('DatasetsScreen: start an experiment from a suggestion', () => {
  /** Opens the rejected suggestion of the first part, starts its dialog and answers what the hub did. */
  async function startDialog(open = vi.fn(async (): Promise<string> => 'e-new')) {
    const opened = vi.fn()
    datasetsHub({ experiments: { open } })
    render(<DatasetsScreen onOpenExperiment={opened} />)
    await screen.findByRole('table', { name: 'Recorded analyses' })
    fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))
    const text = await screen.findByRole('region', { name: 'Text of part 1' })
    fireEvent.click(within(text).getByRole('button', { name: /At the moment when/ }))
    fireEvent.click(screen.getByRole('button', { name: 'See why it was suggested' }))
    await screen.findByRole('heading', { level: 1, name: 'Why it was suggested' })
    fireEvent.click(screen.getByRole('button', { name: 'Start experiment' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Start an experiment' }))
    return { open, opened, dialog }
  }

  it('asks a name in a dialog that says which suggestion it starts from', async () => {
    const { dialog } = await startDialog()

    expect(
      dialog.getByText(
        'It starts from this suggestion: «At the moment when» → «When», rejected in part 1 of Chapter notes. Your agent plans the tests; nothing runs until you start one.'
      )
    ).toBeTruthy()
    expect(dialog.getByRole('textbox', { name: 'Name' })).toBeTruthy()
  })

  it('names a suggestion with no replacement and no decision as it is, so a comment can start one too', async () => {
    datasetsHub()
    render(<DatasetsScreen onOpenExperiment={vi.fn()} />)
    await screen.findByRole('table', { name: 'Recorded analyses' })
    fireEvent.click(within(row('Chapter notes')).getByRole('button', { name: 'Open' }))
    fireEvent.click(await screen.findByRole('button', { name: /^Part 2/ }))
    fireEvent.click(screen.getByRole('button', { name: 'See why it was suggested' }))
    await screen.findByRole('heading', { level: 1, name: 'Why it was suggested' })
    fireEvent.click(screen.getByRole('button', { name: 'Start experiment' }))

    const dialog = within(await screen.findByRole('dialog', { name: 'Start an experiment' }))
    expect(
      dialog.getByText(
        'It starts from this suggestion: «short», not decided in part 2 of Chapter notes. Your agent plans the tests; nothing runs until you start one.'
      )
    ).toBeTruthy()
  })

  it('closes the dialog without calling the hub when the user cancels', async () => {
    const { open, opened, dialog } = await startDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(open).not.toHaveBeenCalled()
    expect(opened).not.toHaveBeenCalled()
  })

  it('closes the dialog with Escape without starting anything, as Cancel does', async () => {
    const { open, opened, dialog } = await startDialog()
    fireEvent.change(dialog.getByRole('textbox', { name: 'Name' }), {
      target: { value: 'Dialogue dash' }
    })

    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Start an experiment' }), { key: 'Escape' })

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(open).not.toHaveBeenCalled()
    expect(opened).not.toHaveBeenCalled()
  })

  it('keeps the dialog open while the hub starts it: another Start does nothing, Escape does not cancel, and the id is handed on', async () => {
    let answer: (id: string) => void = () => undefined
    const open = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          answer = resolve
        })
    )
    const { opened, dialog } = await startDialog(open)
    fireEvent.change(dialog.getByRole('textbox', { name: 'Name' }), {
      target: { value: 'Dialogue dash' }
    })
    const start = dialog.getByRole('button', { name: 'Start' })

    fireEvent.click(start)
    fireEvent.click(start)
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'Start an experiment' }), { key: 'Escape' })

    expect(open).toHaveBeenCalledOnce()
    expect(open).toHaveBeenCalledWith('Dialogue dash', 's-2')
    expect(opened).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Start an experiment' })).toBeTruthy()

    await act(async () => answer('e-new'))

    await waitFor(() => expect(opened).toHaveBeenCalledWith('e-new'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('keeps Start disabled while the name is blank, and never calls the hub', async () => {
    const { open, opened, dialog } = await startDialog()
    const start = dialog.getByRole('button', { name: 'Start' }) as HTMLButtonElement

    expect(start.disabled).toBe(true)
    fireEvent.change(dialog.getByRole('textbox', { name: 'Name' }), { target: { value: '   ' } })
    expect(start.disabled).toBe(true)
    fireEvent.click(start)

    expect(open).not.toHaveBeenCalled()
    expect(opened).not.toHaveBeenCalled()
  })

  it('says why the experiment could not be started and keeps the dialog open', async () => {
    const open = vi.fn(async (): Promise<string> => {
      throw new Error('The hub has no suggestion s-2.')
    })
    const { dialog } = await startDialog(open)

    fireEvent.change(dialog.getByRole('textbox', { name: 'Name' }), {
      target: { value: 'Dialogue dash' }
    })
    fireEvent.click(dialog.getByRole('button', { name: 'Start' }))

    expect(await dialog.findByText('The hub has no suggestion s-2.')).toBeTruthy()
    expect(screen.getByRole('dialog', { name: 'Start an experiment' })).toBeTruthy()
  })

  it('starts the experiment with the trimmed name and the suggestion, closing the dialog and handing the new id on', async () => {
    const { open, opened, dialog } = await startDialog()

    fireEvent.change(dialog.getByRole('textbox', { name: 'Name' }), {
      target: { value: '  Dialogue dash  ' }
    })
    fireEvent.click(dialog.getByRole('button', { name: 'Start' }))

    await waitFor(() => expect(opened).toHaveBeenCalledWith('e-new'))
    expect(open).toHaveBeenCalledWith('Dialogue dash', 's-2')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})
