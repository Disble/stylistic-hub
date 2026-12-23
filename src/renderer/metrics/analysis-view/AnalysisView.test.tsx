// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { fakeHub, RUNNING, serverLifecycle, STARTING } from '../../fake-hub'
import { AnalysisView } from './AnalysisView'
import { analysisDetail } from './analysis-view.fixtures'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** Shows the view of the invented analysis (or of `detail`) and waits for its steps. */
async function open(detail: ObservabilityAnalysisDetail = analysisDetail(), ready = 'Steps') {
  const analysis = vi.fn(async () => detail)
  window.hub = fakeHub({ observability: { analysis } })
  const onOpenMetrics = vi.fn()
  const onOpenExplore = vi.fn()
  render(
    <AnalysisView
      analysisId="an-1"
      label="Dec 18, 10:42"
      onOpenMetrics={onOpenMetrics}
      onOpenExplore={onOpenExplore}
    />
  )
  await (ready === 'Steps' ? screen.findByRole('region', { name: 'Steps' }) : screen.findByText(ready))
  return { analysis, onOpenMetrics, onOpenExplore }
}

/** Every row of the timeline, group rows included, as the text of each. */
function rows(): string[] {
  return within(screen.getByRole('region', { name: 'Steps' }))
    .getAllByTestId('row')
    .map((row) => row.textContent ?? '')
}

/** Selects the step named `name` and returns the panel of the selected step. */
function pick(name: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
  return screen.getByRole('region', { name: 'Selected step' })
}

/** Opens the tab `name` of the selected step's panel. */
function tab(name: string) {
  fireEvent.click(screen.getByRole('tab', { name }))
  return screen.getByRole('region', { name: 'Selected step' })
}

describe('AnalysisView', () => {
  it('asks the hub for the analysis it was given', async () => {
    const { analysis } = await open()
    expect(analysis).toHaveBeenCalledWith('an-1')
  })

  it('waits for the server to run, then shows the steps', async () => {
    const lifecycle = serverLifecycle(STARTING)
    window.hub = fakeHub({
      server: lifecycle.server,
      observability: { analysis: async () => analysisDetail() }
    })
    render(<AnalysisView analysisId="an-1" label="x" onOpenMetrics={vi.fn()} onOpenExplore={vi.fn()} />)

    expect(await screen.findByText('Starting the hub server…')).toBeTruthy()
    act(() => lifecycle.set(RUNNING))

    expect(await screen.findByRole('region', { name: 'Steps' })).toBeTruthy()
  })

  it('shows the breadcrumb and the title the row was opened by', async () => {
    const { onOpenMetrics, onOpenExplore } = await open()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Analysis of Dec 18, 10:42')
    fireEvent.click(screen.getByRole('button', { name: 'Metrics' }))
    fireEvent.click(screen.getByRole('button', { name: 'Explore' }))
    expect(onOpenMetrics).toHaveBeenCalledOnce()
    expect(onOpenExplore).toHaveBeenCalledOnce()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toBe(
      'Metrics › Explore › Dec 18, 10:42'
    )
  })

  it('says the document, the parts and how the analysis ended', async () => {
    await open()
    expect(screen.getByText('Document 7f3a91c2 · 1 part · completed in 2 min 16 s')).toBeTruthy()
  })

  it('names the document by its title and counts the parts', async () => {
    const detail = analysisDetail()
    detail.documentTitle = 'Chapter 3 draft'
    detail.spans[5]!.part = 1
    await open(detail)
    expect(screen.getByText('Chapter 3 draft · 2 parts · completed in 2 min 16 s')).toBeTruthy()
  })

  it.each([
    ['failed', 'failed after 2 min 16 s'],
    ['partial', 'partly completed in 2 min 16 s'],
    ['canceled', 'canceled after 2 min 16 s'],
    ['running', 'running for 2 min 16 s']
  ] as const)('words a %s analysis as "%s"', async (status, words) => {
    const detail = analysisDetail()
    detail.status = status
    await open(detail)
    expect(screen.getByText(`Document 7f3a91c2 · 1 part · ${words}`)).toBeTruthy()
  })

  it('says only the document and the parts when the hub no longer knows the status', async () => {
    const detail = analysisDetail()
    detail.status = null
    await open(detail)
    expect(screen.getByText('Document 7f3a91c2 · 1 part · 2 min 16 s')).toBeTruthy()
  })

  it('shows the four figures of the analysis', async () => {
    await open()
    const header = within(screen.getByRole('banner'))
    const figures = header.getAllByRole('definition').map((value) => value.textContent)
    expect(figures).toEqual(['3', '40.1K', '$0.13', '5'])
    expect(header.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Model calls',
      'Tokens',
      'Cost',
      'Suggestions'
    ])
  })

  it("draws the analysis, its part and then the steps of the part, with each one's tokens, cost and time", async () => {
    await open()
    expect(rows()).toEqual([
      'Analysis40.1K$0.132 min 16 s',
      'Part 134.0K$0.111 min 2 s',
      'Load profile0.3 s',
      'Static check0.5 s',
      'Instructions14.2K$0.0418 s',
      'Correction19.8K$0.0743 s',
      'Save0.3 s',
      'Profile update6.1K$0.0212 s'
    ])
  })

  it('indents the part under the analysis and its steps under the part, and the steps with no part under the analysis', async () => {
    await open()
    const indent = (name: string) =>
      screen.getByText(name, { selector: '[data-testid=row] > span:first-child' }).style.paddingLeft
    expect([indent('Analysis'), indent('Part 1'), indent('Load profile'), indent('Profile update')]).toEqual([
      '0px',
      '14px',
      '28px',
      '14px'
    ])
  })

  it('opens a group for each part, in the order the parts started, and indents a later step with a part under it', async () => {
    const detail = analysisDetail()
    detail.spans[detail.spans.length - 1]!.part = 1
    await open(detail)
    expect(rows().filter((row) => row.startsWith('Part'))).toEqual([
      'Part 134.0K$0.111 min 2 s',
      'Part 26.1K$0.0212 s'
    ])
  })

  it('draws a step asked more than once as one row, with the tokens and cost of every request and the time of all', async () => {
    await open()
    expect(rows().filter((row) => row.startsWith('Correction'))).toEqual(['Correction19.8K$0.0743 s'])
  })

  it('draws the time scale and the legend', async () => {
    await open()
    expect(screen.getByText('34 s')).toBeTruthy()
    expect(screen.getByText('136 s')).toBeTruthy()
    expect(screen.getByText('Model call')).toBeTruthy()
    expect(screen.getByText('On this computer')).toBeTruthy()
  })

  it('places each bar by when the step started and how long it took, and draws a group thinner', async () => {
    await open()
    const bars = screen.getAllByTestId('bar')
    expect(bars).toHaveLength(8)
    expect(bars[5]!.style.left).toBe('13.97%')
    expect(bars[5]!.style.width).toBe('31.62%')
    expect(bars[0]!.style.width).toBe('100.00%')
    expect(bars[1]!.style.height).toBe('4px')
    expect(bars[5]!.style.height).toBe('')
  })

  it('selects the first step at the start', async () => {
    await open()
    const first = screen.getByRole('button', { name: /^Load profile/ })
    expect(first.getAttribute('aria-pressed')).toBe('true')
    const panel = screen.getByRole('region', { name: 'Selected step' })
    expect(within(panel).getByRole('heading', { level: 2 }).textContent).toBe('Load profile')
    expect(within(panel).getByText('Part 1 · runs on this computer, no model call')).toBeTruthy()
  })

  it('shows the step the author picks', async () => {
    await open()
    const panel = pick('Correction')
    expect(within(panel).getByRole('heading', { level: 2 }).textContent).toBe('Correction')
    expect(within(panel).getByText('Part 1 · model call')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Correction/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: /^Load profile/ }).getAttribute('aria-pressed')).toBe('false')
  })

  it('says a step with no part comes after the parts', async () => {
    await open()
    expect(within(pick('Profile update')).getByText('Outside the parts · model call')).toBeTruthy()
  })

  it('details a model call with every figure the record kept of it, in tokens as the mockup writes them', async () => {
    await open()
    const panel = pick('Instructions')
    const details = within(panel)
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent])
    expect(details).toEqual([
      ['Started at', '1 s'],
      ['Duration', '18 s'],
      ['Model', 'claude-sonnet-5-5'],
      ['Prompt version', 'instructions · 3f1c9a2'],
      ['Provider requests', '1'],
      ['Fast tier', 'used'],
      ['Input tokens', '4.1K'],
      ['Cache read tokens', '8.9K'],
      ['Output tokens', '1.2K'],
      ['of which reasoning', '0.4K'],
      ['Cache write tokens', '0'],
      ['Cost', '$0.04'],
      ['Stop reason', 'stop'],
      ['First token after', '0.9 s'],
      ['Speed', '67 tokens per second'],
      ['Response id', 'resp_01H3'],
      ['Suggestions', '2']
    ])
  })

  it('details a step asked twice by the last request, with the figures of both added up', async () => {
    await open()
    const panel = pick('Correction')
    const details = within(panel)
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent])
    expect(details).toEqual([
      ['Started at', '19 s'],
      ['Duration', '43 s'],
      ['Model', 'claude-sonnet-5-5'],
      ['Prompt version', 'correction · a41c9e2'],
      ['Provider requests', '2'],
      ['Fast tier', 'failed, sent again without it'],
      ['Input tokens', '6.4K'],
      ['Cache read tokens', '11.2K'],
      ['Output tokens', '2.2K'],
      ['of which reasoning', '0'],
      ['Cache write tokens', '0'],
      ['Cost', '$0.07'],
      ['Stop reason', 'stop'],
      ['First token after', '2.0 s'],
      ['Speed', '59 tokens per second'],
      ['Response id', 'resp_01H4'],
      ['Suggestions', '3']
    ])
  })

  it('leaves out what the record has not kept, and words the fast tier by what the requests did', async () => {
    await open()
    const panel = pick('Profile update')
    const labels = within(panel)
      .getAllByRole('term')
      .map((term) => term.textContent)
    expect(labels).not.toContain('Fast tier')
    expect(labels).not.toContain('Stop reason')
    expect(labels).not.toContain('First token after')
    expect(labels).not.toContain('Response id')
  })

  it('says the fast tier was not used when the only request was sent without it', async () => {
    const detail = analysisDetail()
    detail.spans = detail.spans.filter((span) => span.id !== 's4a')
    await open(detail)
    expect(within(pick('Correction')).getByText('not used')).toBeTruthy()
  })

  it('warns about a fast-tier failure only for the step where a request failed and was sent again', async () => {
    await open()
    const warning = 'The first request failed on the fast tier and was sent again without it.'
    expect(within(pick('Correction')).getByText(warning)).toBeTruthy()
    expect(within(pick('Instructions')).queryByText(warning)).toBeNull()
  })

  it('shows the error of a request that failed with nothing sent again', async () => {
    const detail = analysisDetail()
    detail.spans[2]!.stopReason = 'error'
    detail.spans[2]!.error = 'Rate limited.'
    await open(detail)
    expect(within(pick('Instructions')).getByText('Rate limited.')).toBeTruthy()
  })

  it('details a local step by when it ran and how long it took', async () => {
    await open()
    const panel = pick('Static check')
    const details = within(panel)
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent])
    expect(details).toEqual([
      ['Started at', '0.3 s'],
      ['Duration', '0.5 s'],
      ['Result', '2 findings passed to the corrector']
    ])
  })

  it('shows what a step received: the system prompt and the text of the part, with its size', async () => {
    await open()
    pick('Instructions')
    const panel = tab('Input')
    expect(within(panel).getByText('System prompt')).toBeTruthy()
    expect(within(panel).getByText('You are a careful copy editor.')).toBeTruthy()
    expect(
      (await within(panel).findAllByText(/^≈ \d+ tokens$/))[0]?.previousElementSibling?.textContent
    ).toBe('Text of the part')
    expect(within(panel).getByText('Habían muchas razones para quedarse.')).toBeTruthy()
  })

  it('shows what a step returned, with its size', async () => {
    await open()
    pick('Instructions')
    const panel = tab('Output')
    expect(within(panel).getByText('1.2K tokens').previousElementSibling?.textContent).toBe('Answer')
    expect(within(panel).getByText(/"suggestions": \[/)).toBeTruthy()
  })

  it('shows the input and output of a local step without a size', async () => {
    await open()
    pick('Load profile')
    expect(within(tab('Input')).getByText(/"documentKey": "7f3a91c2d0"/)).toBeTruthy()
    const panel = tab('Output')
    expect(within(panel).getByText(/Style profile/).parentElement?.textContent).toContain('Output')
    expect(within(panel).queryByText(/tokens/)).toBeNull()
  })

  it('says when a step recorded no input or no output', async () => {
    await open()
    pick('Profile update')
    expect(within(tab('Input')).getByText('This step recorded no input.')).toBeTruthy()
    expect(within(tab('Output')).getByText('This step recorded no output.')).toBeTruthy()
  })

  it('shows what a model call received as the mockup lists it: system prompt, the findings before it, the text of the part', async () => {
    await open()
    pick('Instructions')
    const panel = tab('Input')
    await within(panel).findByText(/^≈ \d+ tokens, read from cache$/)
    const heads = within(panel)
      .getAllByText(/tokens|step before/)
      .map((size) => [size.previousElementSibling?.textContent, size.textContent])
    expect(heads).toEqual([
      ['System prompt', expect.stringMatching(/^≈ \d+ tokens, read from cache$/)],
      ['Static check findings', expect.stringMatching(/^≈ \d+ tokens, from the step before$/)],
      ['Text of the part', expect.stringMatching(/^≈ \d+ tokens$/)]
    ])
    expect(within(panel).getByText(/HABER_IMPERSONAL/)).toBeTruthy()
  })

  it('shows the text of the part a static check received, as the part and not as the request that carried it', async () => {
    await open()
    pick('Static check')
    const panel = tab('Input')
    expect(within(panel).getByText('Text of the part')).toBeTruthy()
    expect(within(panel).getByText('Habían muchas razones para quedarse.')).toBeTruthy()
  })

  it('draws a pending suggestion with a round mark, as an accepted one, and a rejected one with a square', async () => {
    await open()
    pick('Correction')
    const panel = tab('Suggestions')
    const classes = (word: string) =>
      (within(panel).getByText(word).firstElementChild?.className ?? '').split(' ')
    const shared = classes('Accepted').filter((name) => classes('Pending').includes(name))
    expect(shared.some((name) => !classes('Rejected').includes(name))).toBe(true)
  })

  it('says what a step on this computer came to, when the record has it', async () => {
    await open()
    const result = (name: string) =>
      within(pick(name))
        .getAllByRole('term')
        .map((term) => [term.textContent, term.nextElementSibling?.textContent])
        .find(([label]) => label === 'Result')?.[1]
    expect(result('Static check')).toBe('2 findings passed to the corrector')
    expect(result('Save')).toBe('3 suggestions stored')
    expect(result('Load profile')).toBe('Profile read')
  })

  it('lists the suggestions of a model call with their case, state, change and reason', async () => {
    await open()
    pick('Correction')
    const panel = tab('Suggestions')
    const cards = within(panel).getAllByRole('listitem')
    expect(cards.map((card) => card.textContent)).toEqual([
      'ErrorAcceptedHabían muchas razones → Había muchas razonesHaber impersonal va en singular.',
      'ImprovementRejectedComenzó a empezar a caminar → Empezó a caminarRedundancia.',
      'VariantPendingEl día de hoy → HoyForma más breve; ambas son válidas.'
    ])
  })

  it('shows a suggestion that only comments with its reason and no replacement', async () => {
    await open()
    pick('Save')
    const card = within(tab('Suggestions')).getAllByRole('listitem')[3]!
    expect(card.textContent).toBe('No casePendingRevisar el registro de este párrafo.')
    expect(card.textContent).not.toContain('→')
  })

  it('says a model call with no suggestions made none', async () => {
    await open()
    pick('Profile update')
    expect(within(tab('Suggestions')).getByText('This call produced no suggestions.')).toBeTruthy()
  })

  it('says a local step makes no suggestions', async () => {
    await open()
    pick('Load profile')
    expect(
      within(tab('Suggestions')).getByText('Suggestions come from the model calls; this step produced none.')
    ).toBeTruthy()
  })

  it('keeps the tab open when another step is picked', async () => {
    await open()
    pick('Instructions')
    tab('Output')
    const panel = pick('Correction')
    expect(within(panel).getByText(/"suggestions": \[/)).toBeTruthy()
  })

  it('shows an analysis with no steps as empty', async () => {
    const detail = analysisDetail()
    detail.spans = []
    detail.suggestions = []
    await open(detail, 'This analysis recorded no steps.')
    expect(screen.getByText('This analysis recorded no steps.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Selected step' })).toBeNull()
  })

  it('shows why the hub could not give the analysis, and keeps the way back', async () => {
    window.hub = fakeHub({
      observability: {
        analysis: async () => {
          throw new Error('Unknown analysis')
        }
      }
    })
    const onOpenExplore = vi.fn()
    render(
      <AnalysisView
        analysisId="gone"
        label="Dec 1, 08:00"
        onOpenMetrics={vi.fn()}
        onOpenExplore={onOpenExplore}
      />
    )
    expect(await screen.findByText(/Unknown analysis/)).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Steps' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Explore' }))
    expect(onOpenExplore).toHaveBeenCalledOnce()
  })

  it('says in Text when the analysis recorded no parts, and still opens on Steps', async () => {
    const detail = analysisDetail()
    detail.spans = []
    detail.suggestions = []
    await open(detail, 'This analysis recorded no steps.')

    expect(screen.getByRole('tab', { name: 'Steps' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(screen.getByRole('tab', { name: 'Text' }))

    expect(await screen.findByText('This analysis recorded no parts.')).toBeTruthy()
    expect(screen.queryByRole('region', { name: /^Text of/ })).toBeNull()
  })

  it('says in Text when the recorded part holds no text, keeping its picker', async () => {
    const detail = analysisDetail()
    detail.spans = detail.spans.map((span) =>
      span.step === 'static-check' ? { ...span, input: null } : span
    )
    detail.suggestions = []
    await open(detail)

    fireEvent.click(screen.getByRole('tab', { name: 'Text' }))

    expect(await screen.findByText('This analysis recorded no text of this part.')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Part 1/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.queryByRole('region', { name: /^Text of/ })).toBeNull()
  })
})
